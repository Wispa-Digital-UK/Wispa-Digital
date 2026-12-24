import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";
import { calApiBookingSchema, calApiErrorSchema, calBookingListSchema, calCreatedBookingSchema, calSlotsSchema, calWebhookSchema } from "@/lib/validations/calcom";
import type { CalBookingChange, CalConfig, CalEmbed, CalFreeSlot, CalNewBooking, CalNewInterview, CalPrefill, CalProjectRef, CalSlotSearch, CalTrigger } from "@/types/calcom";

/*
 * Cal.com (Cloud or self-hosted) is the scheduling layer: it reads the team's Google Calendar for free slots, sends its own
 * confirmations and reminders, and tells this site about bookings by webhook. Clients book on its booking page
 * (embedded in the portal); each link carries a signed project reference in the booking's metadata, which is how a
 * booking finds its project. Nothing here runs in the browser, so the API key and secret stay on the server.
 */

/** API version headers: the v2 bookings endpoints, and the slots endpoint (which has its own). */
const CAL_API_VERSION = "2024-08-13";
const CAL_SLOTS_VERSION = "2024-09-04";

const TRIGGERS: CalTrigger[] = ["BOOKING_CREATED", "BOOKING_RESCHEDULED", "BOOKING_CANCELLED"];

/** Cal.com Cloud: booking pages on cal.com, the booker's script on app.cal.com and the API v2 on api.cal.com. */
const CLOUD = { origin: "https://cal.com", script: "https://app.cal.com/embed/embed.js", api: "https://api.cal.com" };

/** The time zone bookings made from the admin are in, the same as the times in our emails. */
const CAL_TIME_ZONE = "Europe/London";

/** Cal.com refused a request; `detail` is its own reason, short enough to show the team. */
export class CalApiError extends Error {
  constructor(
    readonly status: number,
    readonly detail: string,
  ) {
    super(`Cal.com answered ${status}: ${detail}`);
  }
}

const isCloud = (baseUrl: string) => /^https:\/\/(app\.)?cal\.com$/i.test(baseUrl);

/** Cal.com's settings, or null until booking is set up (address, user and webhook secret). */
export function calConfig(): CalConfig | null {
  const { CALCOM_BASE_URL, CALCOM_USERNAME, CALCOM_EVENT_SLUG, CALCOM_INTERVIEW_EVENT_SLUG, CALCOM_WEBHOOK_SECRET, CALCOM_API_URL, CALCOM_API_KEY } = env();
  if (!CALCOM_BASE_URL || !CALCOM_USERNAME || !CALCOM_WEBHOOK_SECRET) return null;
  const baseUrl = CALCOM_BASE_URL.replace(/\/$/, "");
  const cloud = isCloud(baseUrl);
  // On Cloud the API's address is known, so the key alone turns it on; self-hosted needs both.
  const apiUrl = CALCOM_API_URL ?? (cloud ? CLOUD.api : undefined);
  return {
    baseUrl: cloud ? CLOUD.origin : baseUrl,
    cloud,
    username: CALCOM_USERNAME,
    eventSlug: CALCOM_EVENT_SLUG,
    interviewSlug: CALCOM_INTERVIEW_EVENT_SLUG ?? CALCOM_EVENT_SLUG,
    webhookSecret: CALCOM_WEBHOOK_SECRET,
    api: apiUrl && CALCOM_API_KEY ? { url: apiUrl.replace(/\/$/, ""), key: CALCOM_API_KEY } : null,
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
    scriptUrl: config.cloud ? CLOUD.script : `${config.baseUrl}/embed/embed.js`,
    calLink: `${config.username}/${config.eventSlug}`,
    config: {
      ...(prefill.name ? { name: prefill.name } : {}),
      ...(prefill.email ? { email: prefill.email } : {}),
      "metadata[ref]": projectRef(config, projectId, prefill.byTeam),
    },
  };
}

/** Cal.com's own pages where whoever booked can move or cancel a booking; the change comes back by webhook. */
export function bookingChangeLinks(config: CalConfig, uid: string): { reschedule: string; cancel: string } {
  const booking = encodeURIComponent(uid);
  return { reschedule: `${config.baseUrl}/reschedule/${booking}`, cancel: `${config.baseUrl}/booking/${booking}?cancel=true` };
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

async function calApi(config: CalConfig, path: string, init: RequestInit = {}, version = CAL_API_VERSION): Promise<unknown> {
  if (!config.api) throw new Error("Set CALCOM_API_URL and CALCOM_API_KEY to use the Cal.com API.");
  const response = await fetch(`${config.api.url}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${config.api.key}`, "cal-api-version": version, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  });
  const text = await response.text();
  if (!response.ok) throw new CalApiError(response.status, errorDetail(text));
  return text ? JSON.parse(text) : null;
}

function errorDetail(text: string): string {
  let body: unknown = null;
  try {
    body = JSON.parse(text);
  } catch {
    // Not JSON: the raw text, trimmed, is the reason.
  }
  const parsed = calApiErrorSchema.safeParse(body);
  return (parsed.success ? parsed.data.error.message : text).trim().slice(0, 200) || "no reason given";
}

/** One booking from the API as a booking change; cancelled ones come back as cancellations. */
function fromApiBooking(item: unknown): CalBookingChange | null {
  const parsed = calApiBookingSchema.safeParse(item);
  if (!parsed.success) return null;
  const booking = parsed.data;
  const startsAt = validDate(booking.start);
  const endsAt = validDate(booking.end);
  if (!startsAt || !endsAt) return null;
  const first = booking.attendees?.[0];
  return {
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
  };
}

/** The latest bookings (up to 100) as booking changes; cancelled ones come back as cancellations. */
export async function listCalBookings(config: CalConfig): Promise<CalBookingChange[]> {
  const body = calBookingListSchema.parse(await calApi(config, "/v2/bookings?take=100"));
  return body.data.flatMap((item) => fromApiBooking(item) ?? []);
}

/**
 * The event's free start times on one day (YYYY-MM-DD in `timeZone`), as ISO times, earliest first. Cal.com works them
 * out from the working hours, the calendar and the event's length and notice, so any of them can be booked.
 */
export async function listCalSlots(config: CalConfig, day: string, timeZone: string): Promise<string[]> {
  const query = new URLSearchParams({ eventTypeSlug: config.eventSlug, username: config.username, start: day, end: day, timeZone });
  const body = calSlotsSchema.parse(await calApi(config, `/v2/slots?${query}`, {}, CAL_SLOTS_VERSION));
  const now = Date.now();
  return Object.values(body.data)
    .flat()
    .map((slot) => validDate(slot.start))
    .filter((start): start is Date => start !== null && start.getTime() > now)
    .sort((a, b) => a.getTime() - b.getTime())
    .map((start) => start.toISOString());
}

/** An event type's free times between two moments, with the event's length, earliest first. */
export async function searchCalSlots(config: CalConfig, search: CalSlotSearch): Promise<CalFreeSlot[]> {
  const query = new URLSearchParams({
    eventTypeSlug: search.eventSlug,
    username: config.username,
    start: search.from.toISOString(),
    end: search.to.toISOString(),
    timeZone: search.timeZone,
    format: "range",
  });
  if (search.movingUid) query.set("bookingUidToReschedule", search.movingUid);
  const body = calSlotsSchema.parse(await calApi(config, `/v2/slots?${query}`, {}, CAL_SLOTS_VERSION));
  const now = Date.now();
  return Object.values(body.data)
    .flat()
    .flatMap((slot) => {
      const start = validDate(slot.start);
      const end = slot.end ? validDate(slot.end) : null;
      if (!start || start.getTime() <= now) return [];
      return { start: start.toISOString(), minutes: end ? Math.round((end.getTime() - start.getTime()) / 60_000) : null };
    })
    .sort((a, b) => a.start.localeCompare(b.start));
}

/** The booking in an API answer. Throws when it came back without a time, which would leave nothing to save. */
function answeredBooking(body: unknown): CalBookingChange {
  const booking = fromApiBooking(calCreatedBookingSchema.parse(body).data);
  if (!booking) throw new CalApiError(502, "the booking came back without a time");
  return booking;
}

/**
 * Books an interview on Cal.com with the candidate as the attendee: it makes the video link, adds it to the calendar
 * and emails them the invite. Throws CalApiError when Cal.com refuses.
 */
export async function createCalInterview(config: CalConfig, interview: CalNewInterview): Promise<CalBookingChange> {
  return answeredBooking(
    await calApi(config, "/v2/bookings", {
      method: "POST",
      body: JSON.stringify({
        start: interview.startsAt.toISOString(),
        eventTypeSlug: config.interviewSlug,
        username: config.username,
        attendee: { ...interview.attendee, timeZone: interview.timeZone, language: "en" },
        metadata: { source: "interview" },
      }),
    }),
  );
}

/** Moves a booking to a new time. Cal.com tells the attendee and gives the booking a new uid. */
export async function moveCalBooking(config: CalConfig, uid: string, startsAt: Date): Promise<CalBookingChange> {
  return answeredBooking(
    await calApi(config, `/v2/bookings/${encodeURIComponent(uid)}/reschedule`, {
      method: "POST",
      body: JSON.stringify({ start: startsAt.toISOString(), reschedulingReason: "Moved by the team" }),
    }),
  );
}

/** A booking as it is now: the video link can be added a moment after the booking is made. */
export const getCalBooking = async (config: CalConfig, uid: string) => answeredBooking(await calApi(config, `/v2/bookings/${encodeURIComponent(uid)}`));

/** Cal.com's own page for a booking, which always shows how to join. */
export const calBookingPage = (config: CalConfig, uid: string) => `${config.baseUrl}/booking/${encodeURIComponent(uid)}`;

/**
 * Books the project's event on Cal.com for the client, as the team. Cal.com checks the calendar is free, makes the
 * video link (Google Meet when that's the event's location), adds it to the calendar and emails the attendee the
 * invite. The length is the event type's. Throws CalApiError when Cal.com refuses, e.g. the time isn't free.
 */
export async function createCalBooking(config: CalConfig, booking: CalNewBooking): Promise<CalBookingChange> {
  const ref = projectRef(config, booking.projectId, true);
  const body = await calApi(config, "/v2/bookings", {
    method: "POST",
    body: JSON.stringify({
      start: booking.startsAt.toISOString(),
      eventTypeSlug: config.eventSlug,
      username: config.username,
      attendee: { name: booking.attendee.name, email: booking.attendee.email, timeZone: CAL_TIME_ZONE, language: "en" },
      metadata: { ref },
    }),
  });
  const created = answeredBooking(body);
  return { ...created, ref: created.ref ?? ref };
}

/** Cancels a booking in Cal.com, which emails the attendee and frees the slot in the calendar. */
export async function cancelCalBooking(config: CalConfig, uid: string, reason: string): Promise<void> {
  await calApi(config, `/v2/bookings/${encodeURIComponent(uid)}/cancel`, { method: "POST", body: JSON.stringify({ cancellationReason: reason }) });
}
