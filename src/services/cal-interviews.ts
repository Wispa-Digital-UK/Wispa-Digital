import "server-only";
import {
  CalApiError,
  calBookingPage,
  calConfig,
  cancelCalBooking,
  createCalInterview,
  getCalBooking,
  moveCalBooking,
  searchCalSlots,
} from "@/lib/calcom";
import { query, queryOne, transaction } from "@/lib/db";
import { formatWithZone, zonedParts, zonedTimeToUtc } from "@/lib/dates";
import { ConflictError } from "@/lib/errors";
import { interviewHref } from "@/lib/hiring-links";
import { addDays, durationLabel } from "@/lib/interviews";
import { INTERVIEW_PARTICIPANTS_TABLE, INTERVIEWS_TABLE } from "@/models/hiring";
import { JOB_APPLICATIONS_TABLE } from "@/models/inbox";
import { logActivity } from "@/services/activity-log";
import { notify } from "@/services/notifications";
import type { CalBookingChange, CalConfig, CalInterviewBooking } from "@/types/calcom";
import type { FreeSlot } from "@/types/hiring";
import type { CalInterviewTime } from "@/types/services";

/*
 * Interviews booked on Cal.com. HR picks a free time, Cal.com makes the video link and emails the candidate the
 * invite, and the interview keeps the booking's uid. A candidate who moves or cancels from Cal.com's email comes back
 * through the webhook. Client meetings are apart, in cal-meetings.
 */

/** Whether choosing Cal.com for an interview can book it there. */
export const calBooksInterviews = () => Boolean(calConfig()?.api);

function connected(): CalConfig {
  const config = calConfig();
  if (!config?.api) throw new ConflictError("Cal.com isn’t connected here. Add its settings and CALCOM_API_KEY, or paste a meeting link.");
  return config;
}

/** Turns a failed call into words for HR: Cal.com's own reason when it refused, or that it didn't answer. */
function refused(action: string, error: unknown): ConflictError {
  console.error(`[calcom] interview: ${action} failed`, error);
  if (error instanceof CalApiError && error.status < 500) return new ConflictError(`Cal.com couldn’t ${action}: ${error.detail}`);
  return new ConflictError(`Cal.com didn’t answer, so it couldn’t ${action}. Try again in a moment.`);
}

/** The free times on one day of `timeZone`, on that zone's clocks. */
export async function listCalInterviewTimes(day: string, timeZone: string, movingUid: string | null = null): Promise<FreeSlot[]> {
  const config = connected();
  const from = zonedTimeToUtc(day, "00:00", timeZone);
  const to = zonedTimeToUtc(addDays(day, 1), "00:00", timeZone);
  if (!from || !to) return [];
  const found = await searchCalSlots(config, { eventSlug: config.interviewSlug, from, to, timeZone, movingUid }).catch((error: unknown) => {
    throw refused("list its free times", error);
  });
  return found.flatMap((slot) => {
    const at = zonedParts(slot.start, timeZone);
    return at.day === day ? [{ time: at.time, minutes: slot.minutes }] : [];
  });
}

/** Refuses a time Cal.com can't book, or a length that isn't the event's (the invitation would state the wrong one). */
async function assertFree(time: CalInterviewTime, movingUid: string | null = null): Promise<void> {
  const free = (await listCalInterviewTimes(time.day, time.timeZone, movingUid)).find((slot) => slot.time === time.time);
  if (!free) throw new ConflictError("That time isn’t free on Cal.com any more. Pick another.", "time");
  if (free.minutes && free.minutes !== time.duration) {
    throw new ConflictError(`Interviews on Cal.com last ${durationLabel(free.minutes)}. Pick the time again to use that length.`, "time");
  }
}

const httpsUrl = (url: string | null) => (url && /^https:\/\/\S+$/i.test(url) ? url : null);

/** The booking with its video link; when the link isn't ready yet, Cal.com's page for the booking, which shows it. */
async function withLink(config: CalConfig, booking: CalBookingChange): Promise<CalInterviewBooking> {
  const link =
    httpsUrl(booking.meetingUrl) ??
    httpsUrl(
      await getCalBooking(config, booking.uid).then(
        (now) => now.meetingUrl,
        () => null,
      ),
    );
  return { uid: booking.uid, meetingUrl: link ?? calBookingPage(config, booking.uid), endsAt: booking.endsAt };
}

/** Books an interview for the candidate. Cal.com emails them its invite, with the link. */
export async function bookCalInterview(time: CalInterviewTime, candidate: { name: string; email: string }): Promise<CalInterviewBooking> {
  const config = connected();
  await assertFree(time);
  const booking = await createCalInterview(config, { startsAt: time.startsAt, timeZone: time.timeZone, attendee: candidate }).catch((error: unknown) => {
    throw refused("book that time", error);
  });
  return withLink(config, booking);
}

/** Moves an interview's booking. Cal.com emails the candidate the new time and gives the booking a new uid. */
export async function moveCalInterview(uid: string, time: CalInterviewTime): Promise<CalInterviewBooking> {
  const config = connected();
  await assertFree(time, uid);
  const booking = await moveCalBooking(config, uid, time.startsAt).catch((error: unknown) => {
    throw refused("move the booking", error);
  });
  return withLink(config, booking);
}

/** Cancels an interview's booking; Cal.com emails the candidate. One already cancelled or gone there counts as done. */
export async function cancelCalInterview(uid: string): Promise<void> {
  const config = connected();
  try {
    await cancelCalBooking(config, uid, "Cancelled by the team");
  } catch (error) {
    const gone = error instanceof CalApiError && (error.status === 404 || /already.*cancel/i.test(error.detail));
    if (!gone) throw refused("cancel the booking", error);
  }
}

/** Frees bookings whose interviews are gone or never got saved. Failures are logged: there is nothing left to undo. */
export async function releaseCalBookings(uids: string[]): Promise<void> {
  await Promise.all(uids.map((uid) => cancelCalInterview(uid).catch((error: unknown) => console.error("[calcom] booking left behind, cancel it in Cal.com:", uid, error))));
}

/**
 * A booking change from the webhook, when the booking is an interview's: a candidate who moved or cancelled from
 * Cal.com's email, or HR in Cal.com itself. Returns whether it was an interview's. Changes made from the admin hold the
 * interview's row until they are saved, so their own webhook finds nothing left to do and tells nobody twice.
 */
export async function recordCalInterviewChange(change: CalBookingChange): Promise<boolean> {
  const uids = change.trigger === "BOOKING_CANCELLED" ? [change.uid] : [change.uid, change.previousUid].filter((uid) => uid !== null);
  return transaction(async (client) => {
    const row = await queryOne<{ id: string; title: string; status: string; starts_at: Date; time_zone: string; application_id: string; candidate: string; participant_ids: string[] }>(
      `select i.id, i.title, i.status, i.starts_at, i.time_zone, i.application_id, a.name as candidate,
         coalesce((select array_agg(p.user_id) from ${INTERVIEW_PARTICIPANTS_TABLE} p where p.interview_id = i.id), '{}') as participant_ids
       from ${INTERVIEWS_TABLE} i join ${JOB_APPLICATIONS_TABLE} a on a.id = i.application_id
       where i.cal_booking_uid = any($1::text[]) for update of i`,
      [uids],
      client,
    );
    if (!row) return false;
    // A late or repeated webhook never brings back an interview that is done or cancelled.
    if (row.status !== "scheduled" && row.status !== "rescheduled") return true;

    const cancelled = change.trigger === "BOOKING_CANCELLED";
    const moved = !cancelled && change.startsAt.getTime() !== row.starts_at.getTime();
    if (cancelled) {
      await query(
        `update ${INTERVIEWS_TABLE} set status = 'cancelled', cancelled_at = now(), cancel_reason = 'Cancelled on Cal.com' where id = $1`,
        [row.id],
        client,
      );
    } else {
      await query(
        `update ${INTERVIEWS_TABLE} set cal_booking_uid = $2, starts_at = $3, ends_at = $4, meeting_url = coalesce($5, meeting_url),
           status = case when $6 then 'rescheduled' else status end,
           confirmation_status = case when $6 then 'pending' else confirmation_status end,
           confirmed_at = case when $6 then null else confirmed_at end,
           reminder_day_sent_at = case when $6 then null else reminder_day_sent_at end,
           reminder_hour_sent_at = case when $6 then null else reminder_hour_sent_at end
         where id = $1`,
        [row.id, change.uid, change.startsAt, change.endsAt, httpsUrl(change.meetingUrl), moved],
        client,
      );
    }
    if (!cancelled && !moved) return true;

    const when = formatWithZone(change.startsAt, "weekdayDateTime", row.time_zone);
    await logActivity(
      client,
      { userId: null, email: "Cal.com" },
      {
        action: cancelled ? "cancel" : "update",
        entityType: "interview",
        entityId: row.id,
        summary: cancelled ? `${row.title} with ${row.candidate} was cancelled on Cal.com` : `${row.title} with ${row.candidate} was moved on Cal.com to ${when}`,
        metadata: { applicationId: row.application_id },
      },
    );
    await notify(
      client,
      { permission: "interviews:view", also: row.participant_ids },
      {
        type: "interview",
        title: `Interview ${cancelled ? "cancelled" : "moved"}: ${row.candidate}`,
        message: cancelled ? `${row.title} · cancelled on Cal.com` : `${row.title} · now ${when}`,
        link: interviewHref(row.id),
      },
    );
    return true;
  });
}
