import { z } from "zod";

/*
 * What this site reads from Cal.com. Everything else in a webhook or API answer is kept but ignored, so a newer
 * Cal.com that adds fields doesn't break anything.
 */

const attendee = z.object({ name: z.string().nullish(), email: z.string().min(3) }).loose();

const metadata = z.record(z.string(), z.unknown()).nullish().transform((value) => value ?? {});

/** A webhook's body: `{ triggerEvent, createdAt, payload }`, signed with X-Cal-Signature-256. */
export const calWebhookSchema = z
  .object({
    triggerEvent: z.string(),
    payload: z
      .object({
        uid: z.string().min(1),
        title: z.string().nullish(),
        startTime: z.string(),
        endTime: z.string(),
        attendees: z.array(attendee).nullish(),
        metadata,
        location: z.string().nullish(),
        videoCallData: z.object({ url: z.string().nullish() }).loose().nullish(),
        rescheduleUid: z.string().nullish(),
        fromReschedule: z.string().nullish(),
      })
      .loose(),
  })
  .loose();

/** One booking from the API's bookings list. */
export const calApiBookingSchema = z
  .object({
    uid: z.string().min(1),
    title: z.string().nullish(),
    start: z.string(),
    end: z.string(),
    status: z.string().nullish(),
    meetingUrl: z.string().nullish(),
    location: z.string().nullish(),
    metadata,
    attendees: z.array(attendee).nullish(),
  })
  .loose();

export const calBookingListSchema = z.object({ data: z.array(z.unknown()) }).loose();

/** The API's answer to a new booking: `{ status, data: booking }`. */
export const calCreatedBookingSchema = z.object({ data: calApiBookingSchema }).loose();

/** The API's free slots: `{ data: { "2026-12-28": [{ start }] } }`, days in the time zone asked for. */
export const calSlotsSchema = z.object({ data: z.record(z.string(), z.array(z.object({ start: z.string(), end: z.string().nullish() }).loose())) }).loose();

/** Which day's free slots the admin wants, and the time zone their browser is in (anything unknown reads as UK time). */
export const calSlotQuerySchema = z.object({
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a day"),
  timeZone: z
    .string()
    .max(64)
    .refine((zone) => {
      try {
        new Intl.DateTimeFormat("en-GB", { timeZone: zone });
        return true;
      } catch {
        return false;
      }
    })
    .catch("Europe/London"),
});

/** The API's error body: `{ status: "error", error: { message } }`; the message says why (busy, too soon, …). */
export const calApiErrorSchema = z.object({ error: z.object({ message: z.string() }).loose() }).loose();
