import "server-only";
import { meetingStatusLabels } from "@/config/projects";
import { cancelCalBooking, calConfig } from "@/lib/calcom";
import { query, queryOne, transaction } from "@/lib/db";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { PROJECTS_TABLE } from "@/models/portal";
import { MEETINGS_TABLE, toMeeting } from "@/models/projects";
import { USERS_TABLE } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import { bookMeetingOnCal } from "@/services/cal-meetings";
import { emailClientAboutMeeting } from "@/services/client-emails";
import { notifyClient } from "@/services/notifications";
import type { AdminActor } from "@/types/auth";
import type { MeetingAddedBy } from "@/types/calcom";
import type { Meeting, MeetingRow, MeetingStatus } from "@/types/models/projects";
import type { MeetingInput } from "@/types/validations";
import { formatWithZone } from "@/lib/dates";

/**
 * Meetings on a project: added by hand, or booked on Cal.com and saved by its webhook (cal_booking_uid). A Cal.com
 * meeting's time belongs to Cal.com: it is moved there, and cancelled there or through its API, never only here.
 */

const ENTITY = "meeting";

const selectMeeting = `select m.*, (m.status = 'scheduled' and m.ends_at > now()) as upcoming, u.name as created_by_name from ${MEETINGS_TABLE} m left join ${USERS_TABLE} u on u.id = m.created_by`;

/** A project's meetings: coming ones soonest first, then past and cancelled ones latest first. */
export async function listProjectMeetings(actor: AdminActor, projectId: string): Promise<Meeting[]> {
  assertCan(actor, "projects:view");
  const rows = await query<MeetingRow>(
    `${selectMeeting} where m.project_id = $1
     order by (m.status = 'scheduled' and m.ends_at > now()) desc,
       case when m.status = 'scheduled' and m.ends_at > now() then m.starts_at end asc,
       m.starts_at desc`,
    [projectId],
  );
  return rows.map(toMeeting);
}

/**
 * Adds a meeting: booked on Cal.com in one of its free slots (it makes the Google Meet link and sends the client the
 * invite), or added by hand for a call set up elsewhere, with whatever link the team pastes.
 */
export async function createMeeting(actor: AdminActor, projectId: string, input: MeetingInput): Promise<MeetingAddedBy> {
  assertCan(actor, "projects:edit");
  if (input.via === "cal") {
    await bookMeetingOnCal(actor, projectId, input);
    return "cal";
  }
  const id = await transaction(async (client) => {
    const row = await queryOne<{ id: string; client_id: string; name: string }>(
      `insert into ${MEETINGS_TABLE} (project_id, client_id, title, starts_at, ends_at, meeting_url, notes, client_notes, status, created_by)
       select p.id, p.client_id, $2, $3, $4, $5, $6, $9, $7, $8 from ${PROJECTS_TABLE} p where p.id = $1
       returning id, client_id, (select name from ${PROJECTS_TABLE} where id = $1) as name`,
      [projectId, input.title, input.startsAt, input.endsAt, input.meetingUrl, input.notes, input.status, actor.userId, input.clientNotes],
      client,
    );
    if (!row) throw new NotFoundError("That project no longer exists.");
    const when = formatWithZone(input.startsAt, "weekdayDateTime");
    await logActivity(client, actor, { action: "create", entityType: ENTITY, entityId: row.id, projectId, summary: `Scheduled “${input.title}” for ${when}` });
    if (input.status === "scheduled") {
      const notice = { type: "meeting" as const, title: `Meeting booked: ${input.title}`, message: `${when} · ${row.name}`, link: "/portal/meetings" };
      await notifyClient(client, row.client_id, notice, projectId);
    }
    return row.id;
  });
  if (input.status === "scheduled") await emailClientAboutMeeting(actor, id, "booked");
  return "hand";
}

/** Cancels a Cal.com booking there first, so the slot frees up and the attendee hears; refuses when no API key is set. */
async function cancelInCal(uid: string, title: string): Promise<void> {
  const config = calConfig();
  if (!config?.api) throw new ConflictError(`“${title}” was booked on Cal.com: cancel it there, and it will update here.`);
  try {
    await cancelCalBooking(config, uid, "Cancelled by the team");
  } catch (error) {
    console.error("[calcom] cancel failed", error);
    throw new ConflictError("Cal.com didn’t cancel the booking. Try again, or cancel it in Cal.com.");
  }
}

export async function updateMeeting(actor: AdminActor, id: string, input: MeetingInput): Promise<void> {
  assertCan(actor, "projects:edit");
  const current = await queryOne<{ cal_booking_uid: string | null; status: MeetingStatus }>(`select cal_booking_uid, status from ${MEETINGS_TABLE} where id = $1`, [id]);
  if (!current) throw new NotFoundError();
  if (current.cal_booking_uid && input.status === "cancelled" && current.status !== "cancelled") await cancelInCal(current.cal_booking_uid, input.title);
  const change = await transaction(async (client) => {
    const before = await queryOne<{ project_id: string; status: MeetingStatus; starts_at: Date }>(
      `select project_id, status, starts_at from ${MEETINGS_TABLE} where id = $1 for update`,
      [id],
      client,
    );
    if (!before) throw new NotFoundError();
    // A Cal.com meeting keeps the time Cal.com gave it; the rest is the team's to edit. A new time needs a new reminder.
    const after = await queryOne<{ starts_at: Date }>(
      `update ${MEETINGS_TABLE} set title = $2,
         starts_at = case when cal_booking_uid is null then $3 else starts_at end, ends_at = case when cal_booking_uid is null then $4 else ends_at end,
         meeting_url = $5, notes = $6, status = $7, client_notes = $8, updated_at = now(),
         reminder_sent_at = case when cal_booking_uid is null and starts_at <> $3 then null else reminder_sent_at end
       where id = $1 returning starts_at`,
      [id, input.title, input.startsAt, input.endsAt, input.meetingUrl, input.notes, input.status, input.clientNotes],
      client,
    );
    const moved = before.status !== input.status;
    await logActivity(client, actor, {
      action: moved ? "status" : "update",
      entityType: ENTITY,
      entityId: id,
      projectId: before.project_id,
      summary: moved ? `Marked “${input.title}” ${meetingStatusLabels[input.status].toLowerCase()}` : `Edited meeting “${input.title}”`,
    });
    if (input.status === "cancelled") return before.status === "cancelled" ? null : "cancelled";
    if (input.status !== "scheduled") return null;
    if (before.status !== "scheduled") return "booked";
    return after && after.starts_at.getTime() !== before.starts_at.getTime() ? "moved" : null;
  });
  if (change) await emailClientAboutMeeting(actor, id, change);
}

/** Cancels a meeting: a Cal.com booking in Cal.com too. The client's portal hears either way. */
export async function cancelMeeting(actor: AdminActor, id: string): Promise<void> {
  assertCan(actor, "projects:edit");
  const meeting = await queryOne<{ title: string; cal_booking_uid: string | null; status: MeetingStatus }>(`select title, cal_booking_uid, status from ${MEETINGS_TABLE} where id = $1`, [id]);
  if (!meeting) throw new NotFoundError();
  if (meeting.status === "cancelled") return;
  if (meeting.cal_booking_uid) await cancelInCal(meeting.cal_booking_uid, meeting.title);
  const cancelled = await transaction(async (client) => {
    const row = await queryOne<{ title: string; project_id: string; client_id: string; starts_at: Date; name: string }>(
      `update ${MEETINGS_TABLE} m set status = 'cancelled', updated_at = now() from ${PROJECTS_TABLE} p
       where m.id = $1 and p.id = m.project_id and m.status <> 'cancelled' returning m.title, m.project_id, m.client_id, m.starts_at, p.name`,
      [id],
      client,
    );
    if (!row) return false;
    await logActivity(client, actor, { action: "cancel", entityType: ENTITY, entityId: id, projectId: row.project_id, summary: `Cancelled meeting “${row.title}”` });
    const notice = { type: "meeting" as const, title: `Meeting cancelled: ${row.title}`, message: `${formatWithZone(row.starts_at, "weekdayDateTime")} · ${row.name}`, link: "/portal/meetings" };
    await notifyClient(client, row.client_id, notice, row.project_id);
    return true;
  });
  if (cancelled) await emailClientAboutMeeting(actor, id, "cancelled");
}

/** Deletes a meeting. A Cal.com booking still to come must be cancelled first, so nobody turns up to a deleted one. */
export async function deleteMeeting(actor: AdminActor, id: string): Promise<void> {
  assertCan(actor, "projects:edit");
  const live = await queryOne<{ title: string }>(
    `select title from ${MEETINGS_TABLE} where id = $1 and cal_booking_uid is not null and status = 'scheduled' and ends_at > now()`,
    [id],
  );
  if (live) throw new ConflictError(`“${live.title}” is still booked on Cal.com. Cancel it first, then delete it.`);
  await transaction(async (client) => {
    const row = await queryOne<{ title: string; project_id: string }>(`delete from ${MEETINGS_TABLE} where id = $1 returning title, project_id`, [id], client);
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, { action: "delete", entityType: ENTITY, entityId: id, projectId: row.project_id, summary: `Deleted meeting “${row.title}”` });
  });
}
