import "server-only";
import { siteUrl } from "@/config/site";
import { bookingLink, CalApiError, calConfig, createCalBooking, listCalBookings, listCalSlots, readProjectRef } from "@/lib/calcom";
import { query, queryOne, transaction } from "@/lib/db";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { CLIENT_CONTACTS_TABLE, CLIENTS_TABLE } from "@/models/crm";
import { PROJECTS_TABLE } from "@/models/portal";
import { MEETINGS_TABLE, PROJECT_CONTACTS_TABLE } from "@/models/projects";
import { logActivity } from "@/services/activity-log";
import { sendTeamAlert } from "@/services/emails";
import { notify, notifyClient } from "@/services/notifications";
import type { AdminActor } from "@/types/auth";
import type { CalBookingChange, CalConfig, CalProjectRef, CalRecordResult, ProjectBooking } from "@/types/calcom";
import type { Queryable } from "@/types/db";
import type { MeetingInput } from "@/types/validations";
import { formatWithZone } from "@/lib/dates";

/*
 * Bookings from Cal.com land in the meetings table. The webhook is the main path; a sync from the project workspace
 * fills anything a missed webhook left out. A booking belongs to the project named by the signed reference in its
 * metadata, so it always lands on that project's own client, whatever the person typed into the form.
 */

interface BookingProject {
  id: string;
  name: string;
  client_id: string;
}

const minutes = (change: CalBookingChange) => Math.round((change.endsAt.getTime() - change.startsAt.getTime()) / 60_000);

/** The project a change belongs to: from its reference, or else from a meeting already saved under one of its ids. */
async function projectFor(ref: CalProjectRef | null, change: CalBookingChange): Promise<BookingProject | null> {
  if (ref) return queryOne<BookingProject>(`select id, name, client_id from ${PROJECTS_TABLE} where id = $1`, [ref.projectId]);
  const uids = [change.uid, change.previousUid].filter(Boolean);
  return queryOne<BookingProject>(
    `select p.id, p.name, p.client_id from ${MEETINGS_TABLE} m join ${PROJECTS_TABLE} p on p.id = m.project_id
     where m.cal_booking_uid = any($1::text[]) limit 1`,
    [uids],
  );
}

/**
 * Writes one change to the meetings table and says what it did: a new booking, a reschedule (the row follows its
 * new uid), a cancellation, or an update to a booking already saved (a repeated webhook or a sync). A cancellation
 * of a booking that was never saved does nothing. The team's title and notes are kept on later updates.
 */
async function saveChange(client: Queryable, project: BookingProject, change: CalBookingChange): Promise<{ id: string; change: CalRecordResult["change"] } | null> {
  if (change.trigger === "BOOKING_CANCELLED") {
    const row = await queryOne<{ id: string; status: string }>(
      `select id, status from ${MEETINGS_TABLE} where cal_booking_uid = $1 and project_id = $2 for update`,
      [change.uid, project.id],
      client,
    );
    if (!row) return null;
    if (row.status === "cancelled") return { id: row.id, change: "updated" };
    await query(`update ${MEETINGS_TABLE} set status = 'cancelled', updated_at = now() where id = $1`, [row.id], client);
    return { id: row.id, change: "cancelled" };
  }

  if (change.previousUid) {
    const moved = await queryOne<{ id: string }>(
      `update ${MEETINGS_TABLE} set cal_booking_uid = $3, starts_at = $4, ends_at = $5, meeting_url = coalesce($6, meeting_url), status = 'scheduled', updated_at = now()
       where cal_booking_uid = $1 and project_id = $2
         and not exists (select 1 from ${MEETINGS_TABLE} where cal_booking_uid = $3)
       returning id`,
      [change.previousUid, project.id, change.uid, change.startsAt, change.endsAt, change.meetingUrl],
      client,
    );
    if (moved) return { id: moved.id, change: "rescheduled" };
  }

  const row = await queryOne<{ id: string; inserted: boolean; moved: boolean }>(
    `with old as (select starts_at from ${MEETINGS_TABLE} where cal_booking_uid = $3)
     insert into ${MEETINGS_TABLE} (project_id, client_id, cal_booking_uid, title, starts_at, ends_at, meeting_url, status, client_booked, attendee_name, attendee_email)
     values ($1, $2, $3, $4, $5, $6, $7, 'scheduled', $8, $9, $10)
     on conflict (cal_booking_uid) do update set
       starts_at = excluded.starts_at, ends_at = excluded.ends_at, meeting_url = coalesce(excluded.meeting_url, ${MEETINGS_TABLE}.meeting_url),
       attendee_name = coalesce(excluded.attendee_name, ${MEETINGS_TABLE}.attendee_name), attendee_email = coalesce(excluded.attendee_email, ${MEETINGS_TABLE}.attendee_email),
       -- A repeated or late webhook never brings back a cancelled booking (a reschedule arrives under a new uid).
       status = case when ${MEETINGS_TABLE}.status in ('completed', 'cancelled') then ${MEETINGS_TABLE}.status else 'scheduled' end, updated_at = now()
     where ${MEETINGS_TABLE}.project_id = excluded.project_id
     returning id, (xmax = 0) as inserted, coalesce((select starts_at from old) <> ${MEETINGS_TABLE}.starts_at, false) as moved`,
    [
      project.id,
      project.client_id,
      change.uid,
      change.title.slice(0, 160),
      change.startsAt,
      change.endsAt,
      change.meetingUrl,
      !change.byTeam,
      change.attendee?.name?.slice(0, 200) ?? null,
      change.attendee?.email.slice(0, 320) ?? null,
    ],
    client,
  );
  if (!row) return null;
  if (change.previousUid) {
    // The new booking was saved first (its own webhook came before the reschedule): the old one is gone in Cal.com.
    await query(`update ${MEETINGS_TABLE} set status = 'cancelled', updated_at = now() where cal_booking_uid = $1 and project_id = $2 and status = 'scheduled'`, [change.previousUid, project.id], client);
  }
  // A webhook Cal.com repeats changes nothing, so it tells nobody twice.
  return { id: row.id, change: row.inserted ? "booked" : row.moved ? "rescheduled" : "updated" };
}

const headlines: Record<Exclude<CalRecordResult["change"], "updated">, { staff: string; client: string; emoji: string }> = {
  booked: { staff: "Meeting booked", client: "Meeting booked", emoji: "📅" },
  rescheduled: { staff: "Meeting moved", client: "Meeting moved", emoji: "🔁" },
  cancelled: { staff: "Meeting cancelled", client: "Meeting cancelled", emoji: "✖️" },
};

/**
 * A booking change from the Cal.com webhook: saves it, then tells the team (dashboard and email, when the client
 * booked) and the client's portal. Bookings without a valid project reference aren't ours and are skipped.
 */
export async function recordCalChange(config: CalConfig, incoming: CalBookingChange): Promise<CalRecordResult | null> {
  const ref = readProjectRef(config, incoming.ref);
  const change: CalBookingChange = { ...incoming, byTeam: ref?.byTeam ?? false };
  const project = await projectFor(ref, change);
  if (!project) return null;
  const saved = await transaction(async (client) => {
    const result = await saveChange(client, project, change);
    if (!result || result.change === "updated") return result;
    const headline = headlines[result.change];
    const who = change.byTeam ? "the team" : (change.attendee?.name ?? change.attendee?.email ?? "the client");
    const when = formatWithZone(change.startsAt, "weekdayDateTime");
    await logActivity(
      client,
      { userId: null, email: change.byTeam ? "Cal.com" : (change.attendee?.email ?? "Cal.com"), type: change.byTeam ? "staff" : "client" },
      {
        action: result.change === "booked" ? "create" : result.change === "cancelled" ? "cancel" : "update",
        entityType: "meeting",
        entityId: result.id,
        projectId: project.id,
        summary: `${headline.staff} on Cal.com by ${who}: “${change.title}”${result.change === "cancelled" ? "" : `, ${when}`}`,
      },
    );
    await notify(
      client,
      { permission: "projects:edit" },
      { type: "meeting", title: `${headline.staff}: ${change.title}`, message: `${when} · ${project.name}`, link: `/admin/projects/${project.id}?tab=meetings` },
    );
    await notifyClient(client, project.client_id, { type: "meeting", title: `${headline.client}: ${change.title}`, message: `${when} · ${project.name}`, link: "/portal/meetings" }, project.id);
    return result;
  });
  if (!saved) return null;

  if (!change.byTeam && saved.change !== "updated") {
    const headline = headlines[saved.change];
    const attendee = change.attendee;
    await sendTeamAlert(
      "meeting",
      {
        subject: `${headline.emoji} ${headline.staff}: ${change.title} · ${project.name}`,
        heading: `${headline.staff} on ${project.name}`,
        preheader: `${change.title}, ${formatWithZone(change.startsAt, "weekdayDateTime")}`,
        facts: [
          ["Meeting", change.title],
          ["When", formatWithZone(change.startsAt, "weekdayDateTime")],
          ["Length", `${minutes(change)} min`],
          ["Project", project.name],
          ...(attendee ? [["Booked by", attendee.name ? `${attendee.name} (${attendee.email})` : attendee.email] as [string, string]] : []),
          ...(change.meetingUrl && saved.change !== "cancelled" ? [["Join", change.meetingUrl] as [string, string]] : []),
        ],
        link: new URL(`/admin/projects/${project.id}?tab=meetings`, siteUrl).toString(),
        linkLabel: "Open the project",
        replyTo: attendee?.email,
      },
      { projectId: project.id, clientId: project.client_id },
    );
  }
  return { meetingId: saved.id, projectId: project.id, projectName: project.name, clientId: project.client_id, change: saved.change };
}

/**
 * Pulls this project's bookings from the Cal.com API (its latest 100) and saves any the webhook missed, quietly:
 * no notifications or emails. Bookings that have ended are marked completed. Returns how many were new or changed.
 */
export async function syncProjectMeetings(actor: AdminActor, projectId: string): Promise<number> {
  assertCan(actor, "projects:edit");
  const config = calConfig();
  if (!config?.api) throw new ConflictError("Add CALCOM_API_URL and CALCOM_API_KEY to sync from Cal.com.");
  const project = await queryOne<BookingProject>(`select id, name, client_id from ${PROJECTS_TABLE} where id = $1`, [projectId]);
  if (!project) throw new NotFoundError();
  let bookings: CalBookingChange[];
  try {
    bookings = (await listCalBookings(config)).flatMap((change) => {
      const ref = readProjectRef(config, change.ref);
      return ref?.projectId === projectId ? [{ ...change, byTeam: ref.byTeam }] : [];
    });
  } catch (error) {
    console.error("[calcom] sync failed", error);
    throw new ConflictError("Cal.com didn’t answer. Check CALCOM_API_URL and the API key, then try again.");
  }
  return transaction(async (client) => {
    let changed = 0;
    for (const booking of bookings) {
      const result = await saveChange(client, project, booking);
      if (result && result.change !== "updated") changed += 1;
    }
    await query(
      `update ${MEETINGS_TABLE} set status = 'completed', updated_at = now()
       where project_id = $1 and cal_booking_uid is not null and status = 'scheduled' and ends_at < now()`,
      [projectId],
      client,
    );
    await logActivity(client, actor, {
      action: "update",
      entityType: "meeting",
      projectId,
      summary: `Synced meetings from Cal.com: ${changed} new or changed`,
    });
    return changed;
  });
}

/** The free times on one day for "Schedule meeting", from Cal.com, so the team only picks a time that can be booked. */
export async function listFreeSlots(actor: AdminActor, day: string, timeZone: string): Promise<string[]> {
  assertCan(actor, "projects:edit");
  const config = calConfig();
  if (!config?.api) throw new ConflictError("Add CALCOM_API_KEY to book on Cal.com from here.");
  try {
    return await listCalSlots(config, day, timeZone);
  } catch (error) {
    console.error("[calcom] slots failed", error);
    throw new ConflictError("Cal.com didn’t answer with free times. Try again in a moment.");
  }
}

/** Whether "Add meeting" can book on Cal.com: booking is set up and an API key is there. */
export const canBookOnCal = () => Boolean(calConfig()?.api);

/** Who the team books for: the project's main contact with an email, or else the client. Null for no such project. */
function bookingContact(projectId: string) {
  return queryOne<{ name: string; email: string | null }>(
    `select coalesce(main.name, c.name) as name, coalesce(main.email, c.email) as email
     from ${PROJECTS_TABLE} p
     join ${CLIENTS_TABLE} c on c.id = p.client_id
     left join lateral (
       select cc.name, cc.email from ${PROJECT_CONTACTS_TABLE} pc join ${CLIENT_CONTACTS_TABLE} cc on cc.id = pc.contact_id
       where pc.project_id = p.id and pc.is_main and cc.email is not null
     ) main on true
     where p.id = $1`,
    [projectId],
  );
}

/**
 * "Add meeting" with no join link: books it on Cal.com for the client, which makes the Google Meet link, puts it in
 * the calendar and emails the invite (so nothing is emailed from here). The webhook for the same booking may land
 * before or after this saves it; either way it is saved once, with the team's title and notes.
 */
export async function bookMeetingOnCal(actor: AdminActor, projectId: string, input: MeetingInput): Promise<void> {
  assertCan(actor, "projects:edit");
  const config = calConfig();
  if (!config?.api) throw new ConflictError("Add CALCOM_API_KEY to book on Cal.com from here, or paste a join link.");
  const contact = await bookingContact(projectId);
  if (!contact) throw new NotFoundError("That project no longer exists.");
  if (!contact.email) throw new ConflictError("The client has no email for the invite. Add one to the main contact, or paste a join link to add it by hand.");
  let booked: CalBookingChange;
  try {
    booked = await createCalBooking(config, { projectId, startsAt: input.startsAt, attendee: { name: contact.name, email: contact.email } });
  } catch (error) {
    console.error("[calcom] booking failed", error);
    if (error instanceof CalApiError && error.status < 500) throw new ConflictError(`Cal.com couldn’t book that time: ${error.detail}`);
    throw new ConflictError("Cal.com didn’t answer. Try again, or use “Book for the client” on the Cal.com card.");
  }
  const result = await recordCalChange(config, { ...booked, title: input.title });
  if (!result) throw new ConflictError("Booked on Cal.com, but it couldn’t be saved here. Use “Sync from Cal.com”.");
  await query(`update ${MEETINGS_TABLE} set title = $2, notes = $3, created_by = $4, updated_at = now() where id = $1`, [result.meetingId, input.title, input.notes, actor.userId]);
}

/** The project's booking links, or null until Cal.com is set up. The team's link is filled in with the main contact. */
export async function getProjectBooking(actor: AdminActor, projectId: string): Promise<ProjectBooking | null> {
  assertCan(actor, "projects:view");
  const config = calConfig();
  if (!config) return null;
  const contact = await bookingContact(projectId);
  if (!contact) throw new NotFoundError();
  return {
    clientLink: bookingLink(config, projectId),
    teamLink: contact.email ? bookingLink(config, projectId, { name: contact.name, email: contact.email, byTeam: true }) : null,
    canSync: Boolean(config.api),
  };
}
