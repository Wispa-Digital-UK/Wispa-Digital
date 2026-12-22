import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";
import { calApiBookingSchema, calBookingListSchema, calWebhookSchema } from "@/lib/validations/calcom";
import type { CalBookingChange, CalConfig, CalEmbed, CalPrefill, CalProjectRef, CalTrigger } from "@/types/calcom";

/*
 * Cal.com, self-hosted, is the scheduling layer: it reads the team's Google Calendar for free slots, sends its own
 * confirmations and reminders, and tells this site about bookings by webhook. Clients book on its booking page
 * (embedded in the portal); each link carries a signed project reference in the booking's metadata, which is how a
 * booking finds its project. Nothing here runs in the browser, so the API key and secret stay on the server.
 */

/** API version header for the v2 bookings endpoints. */
const CAL_API_VERSION = "2024-08-13";

const TRIGGERS: CalTrigger[] = ["BOOKING_CREATED", "BOOKING_RESCHEDULED", "BOOKING_CANCELLED"];

/** Cal.com's settings, or null until booking is set up (address, user and webhook secret). */
export function calConfig(): CalConfig | null {
  const { CALCOM_BASE_URL, CALCOM_USERNAME, CALCOM_EVENT_SLUG, CALCOM_WEBHOOK_SECRET, CALCOM_API_URL, CALCOM_API_KEY } = env();
  if (!CALCOM_BASE_URL || !CALCOM_USERNAME || !CALCOM_WEBHOOK_SECRET) return null;
  return {
    baseUrl: CALCOM_BASE_URL.replace(/\/$/, ""),
    username: CALCOM_USERNAME,
    eventSlug: CALCOM_EVENT_SLUG,
    webhookSecret: CALCOM_WEBHOOK_SECRET,
    api: CALCOM_API_URL && CALCOM_API_KEY ? { url: CALCOM_API_URL.replace(/\/$/, ""), key: CALCOM_API_KEY } : null,
  };
}

/** Who a booking link is for: "c" (the client books) or "t" (the team books on their behalf). */
type RefBy = "c" | "t";

const sign = (config: CalConfig, projectId: string, by: RefBy) =>
  createHmac("sha256", config.webhookSecret).update(`wispa-project:${projectId}:${by}`).digest("hex").slice(0, 32);

/**
 * "<project id>.<c|t>.<signature>": put in a booking's metadata, it can't be changed to point at another project,
 * and a client can't pass their booking off as the team's (which would skip the team's alert).
 */
export function projectRef(config: CalConfig, projectId: string, byTeam = false): string {
  const by: RefBy = byTeam ? "t" : "c";
  return `${projectId}.${by}.${sign(config, projectId, by)}`;
}

/** The project a booking belongs to and who booked it, or null when its reference is missing or was tampered with. */
export function readProjectRef(config: CalConfig, ref: unknown): CalProjectRef | null {
  if (typeof ref !== "string") return null;
  const [projectId, by, signature, extra] = ref.split(".");
  if (!projectId || (by !== "c" && by !== "t") || !signature || extra !== undefined || !/^[0-9a-f-]{36}$/.test(projectId)) return null;
  const expected = Buffer.from(sign(config, projectId, by));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given) ? { projectId, byTeam: by === "t" } : null;
}

/** The booking page for a project, filled in with whoever is booking. */
export function bookingLink(config: CalConfig, projectId: string, prefill: CalPrefill = {}): string {
  const url = new URL(`${config.baseUrl}/${encodeURIComponent(config.username)}/${encodeURIComponent(config.eventSlug)}`);
  if (prefill.name) url.searchParams.set("name", prefill.name);
  if (prefill.email) url.searchParams.set("email", prefill.email);
  url.searchParams.set("metadata[ref]", projectRef(config, projectId, prefill.byTeam));
  return url.toString();
}

/** The same booking for Cal.com's embedded booker: the event, and the prefill and project reference as its config. */
export function bookingEmbed(config: CalConfig, projectId: string, prefill: CalPrefill = {}): CalEmbed {
  return {
    origin: config.baseUrl,
    calLink: `${config.username}/${config.eventSlug}`,
    config: {
      ...(prefill.name ? { name: prefill.name } : {}),
      ...(prefill.email ? { email: prefill.email } : {}),
      "metadata[ref]": projectRef(config, projectId, prefill.byTeam),
    },
  };
}

/** Checks X-Cal-Signature-256: the hex HMAC-SHA256 of the exact body, with the webhook's secret. */
export function verifyCalSignature(config: CalConfig, body: string, header: string | null): boolean {
  if (!header) return false;
  const expected = Buffer.from(createHmac("sha256", config.webhookSecret).update(body).digest("hex"));
  const given = Buffer.from(header.trim().toLowerCase());
  return expected.length === given.length && timingSafeEqual(expected, given);
}

const httpUrl = (value: unknown): string | null => (typeof value === "string" && /^https?:\/\//i.test(value) ? value : null);

const validDate = (value: string): Date | null => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

/** A webhook body as a booking change, or null for events and shapes this site doesn't use. */
export function parseCalWebhook(body: unknown): CalBookingChange | null {
  const parsed = calWebhookSchema.safeParse(body);
  if (!parsed.success) return null;
  const { triggerEvent, payload } = parsed.data;
  const trigger = TRIGGERS.find((value) => value === triggerEvent);
  const startsAt = validDate(payload.startTime);
  const endsAt = validDate(payload.endTime);
  if (!trigger || !startsAt || !endsAt) return null;
  const first = payload.attendees?.[0];
  const previousUid = payload.rescheduleUid ?? payload.fromReschedule ?? null;
  return {
    trigger,
    uid: payload.uid,
    previousUid: previousUid && previousUid !== payload.uid ? previousUid : null,
    title: payload.title?.trim() || "Meeting",
    startsAt,
    endsAt,
    meetingUrl: httpUrl(payload.metadata.videoCallUrl) ?? httpUrl(payload.videoCallData?.url) ?? httpUrl(payload.location),
    attendee: first ? { name: first.name ?? null, email: first.email } : null,
    ref: typeof payload.metadata.ref === "string" ? payload.metadata.ref : null,
    // Set from the verified reference when the change is recorded, never from a plain metadata field.
    byTeam: false,
  };
}

async function calApi(config: CalConfig, path: string, init: RequestInit = {}): Promise<unknown> {
  if (!config.api) throw new Error("Set CALCOM_API_URL and CALCOM_API_KEY to use the Cal.com API.");
  const response = await fetch(`${config.api.url}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${config.api.key}`, "cal-api-version": CAL_API_VERSION, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`Cal.com answered ${response.status}: ${text.slice(0, 200)}`);
  return text ? JSON.parse(text) : null;
}

/** The latest bookings (up to 100) as booking changes; cancelled ones come back as cancellations. */
export async function listCalBookings(config: CalConfig): Promise<CalBookingChange[]> {
  const body = calBookingListSchema.parse(await calApi(config, "/v2/bookings?take=100"));
  const changes: CalBookingChange[] = [];
  for (const item of body.data) {
    const parsed = calApiBookingSchema.safeParse(item);
    if (!parsed.success) continue;
    const booking = parsed.data;
    const startsAt = validDate(booking.start);
    const endsAt = validDate(booking.end);
    if (!startsAt || !endsAt) continue;
    const first = booking.attendees?.[0];
    changes.push({
      trigger: booking.status?.toLowerCase() === "cancelled" ? "BOOKING_CANCELLED" : "BOOKING_CREATED",
      uid: booking.uid,
      previousUid: null,
      title: booking.title?.trim() || "Meeting",
      startsAt,
      endsAt,
      meetingUrl: httpUrl(booking.meetingUrl) ?? httpUrl(booking.metadata.videoCallUrl) ?? httpUrl(booking.location),
      attendee: first ? { name: first.name ?? null, email: first.email } : null,
      ref: typeof booking.metadata.ref === "string" ? booking.metadata.ref : null,
      byTeam: false,
    });
  }
  return changes;
}

/** Cancels a booking in Cal.com, which emails the attendee and frees the slot in the calendar. */
export async function cancelCalBooking(config: CalConfig, uid: string, reason: string): Promise<void> {
  await calApi(config, `/v2/bookings/${encodeURIComponent(uid)}/cancel`, { method: "POST", body: JSON.stringify({ cancellationReason: reason }) });
}
