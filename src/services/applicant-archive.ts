import "server-only";
import { removalReasons } from "@/config/hiring";
import { query, queryOne, transaction } from "@/lib/db";
import { ConflictError, isUndefinedColumn, NotFoundError, PermissionError } from "@/lib/errors";
import { COMING_UP_SQL, namesList } from "@/lib/interviews";
import { assertCan } from "@/lib/permissions";
import { privateBucket, removeObjects } from "@/lib/storage";
import { sameName } from "@/lib/text";
import { EMAIL_LOG_TABLE } from "@/models/email";
import { INTERVIEWS_TABLE, OFFERS_TABLE } from "@/models/hiring";
import { JOB_APPLICATIONS_TABLE } from "@/models/inbox";
import { OTHER_APPLICATIONS_SQL } from "@/models/people";
import { ACTIVITY_LOG_TABLE, NOTIFICATIONS_TABLE } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import { releaseCalBookings } from "@/services/cal-interviews";
import { askDriveRemoval } from "@/services/drive-removal";
import type { AdminActor } from "@/types/auth";
import type { ArchivableRow } from "@/types/hiring";
import type { RemovalInput } from "@/types/validations";

/*
 * Taking people off the lists. Archiving keeps everything and can be taken back. Removing for good is for someone who
 * asks us to, or for a mistake.
 */

const ENTITY = "job_application";

/** Archives applicants or puts them back, with every CV joined to them. Returns how many changed. */
async function setArchived(actor: AdminActor, ids: string[], archived: boolean): Promise<number> {
  assertCan(actor, "applicants:decide");
  return transaction(async (client) => {
    const rows = await query<ArchivableRow>(
      `select a.id, a.name, a.job_title, a.archived_at is not null as archived,
         exists (select 1 from ${INTERVIEWS_TABLE} i where i.application_id = a.id and ${COMING_UP_SQL}) as has_interview,
         a.hiring_progress is distinct from 'hired'
           and exists (select 1 from ${OFFERS_TABLE} o where o.application_id = a.id and o.status in ('draft', 'approved', 'sent', 'accepted')) as has_offer
       from ${JOB_APPLICATIONS_TABLE} a where a.id = any($1::uuid[]) and a.joined_to is null order by a.id for update of a`,
      [ids],
      client,
    );
    if (!rows.length) throw new NotFoundError();
    const changing = rows.filter((row) => row.archived !== archived);
    if (archived) {
      const booked = changing.filter((row) => row.has_interview);
      if (booked.length) throw new ConflictError(`Cancel the interview still to come first: ${namesList(booked.map((row) => row.name))}.`);
      const offered = changing.filter((row) => row.has_offer);
      if (offered.length) throw new ConflictError(`Finish the open offer first: ${namesList(offered.map((row) => row.name))}.`);
    }
    if (!changing.length) return 0;
    await query(
      `update ${JOB_APPLICATIONS_TABLE} set archived_at = ${archived ? "now()" : "null"}, archived_by = $2
       where id = any($1::uuid[]) or joined_to = any($1::uuid[])`,
      [changing.map((row) => row.id), archived ? actor.userId : null],
      client,
    );
    for (const row of changing) {
      await logActivity(client, actor, { action: archived ? "archive" : "restore", entityType: ENTITY, entityId: row.id, summary: `${archived ? "Archived" : "Restored"} ${row.name} (${row.job_title})` });
    }
    return changing.length;
  }).catch((error: unknown) => {
    if (isUndefinedColumn(error)) throw new ConflictError("Archiving isn’t switched on yet: the database update for it hasn’t been run. Nothing was changed.");
    throw error;
  });
}

export const archiveApplicants = (actor: AdminActor, ids: string[]) => setArchived(actor, ids, true);

/** Back on the lists, in the stage they were in. */
export const restoreApplicants = (actor: AdminActor, ids: string[]) => setArchived(actor, ids, false);

/**
 * Removes one person for good: the CV files, scores, notes, interviews, emails and history. When they asked for it, their
 * applications for other jobs go too; a mistake is only the one. Admins only, with the name typed. If a file can't be
 * removed, nothing is, so it can be tried again. What stays is who did it, when and why, without the person's details.
 * Returns whether the Google Drive backup has something of theirs, which the caller has removed next.
 */
export async function removeApplicant(actor: AdminActor, id: string, { reason, name }: RemovalInput): Promise<{ inDrive: boolean }> {
  if (actor.role !== "admin") throw new PermissionError("Only an admin can remove someone for good.");
  const { bookings, inDrive } = await transaction(async (client) => {
    const person = await queryOne<{ name: string; joined_to: string | null }>(`select name, joined_to from ${JOB_APPLICATIONS_TABLE} where id = $1 for update`, [id], client);
    if (!person) throw new NotFoundError();
    if (person.joined_to) throw new ConflictError("This CV is part of another application. Open that one instead.");
    if (!sameName(person.name, name)) throw new ConflictError(`That isn’t the name on this application. Type “${person.name}”.`, "name");

    const others = reason === "asked" ? await query<{ id: string }>(`select b.id ${OTHER_APPLICATIONS_SQL}`, [id], client) : [];
    const heads = [id, ...others.map((row) => row.id)];
    const rows = await query<{ id: string; cv_path: string | null }>(
      `select id, cv_path from ${JOB_APPLICATIONS_TABLE} where id = any($1::uuid[]) or joined_to = any($1::uuid[]) order by id for update`,
      [heads],
      client,
    );
    const ids = rows.map((row) => row.id);
    const interviews = await query<{ id: string; uid: string | null }>(
      `select i.id, case when i.status in ('scheduled', 'rescheduled') and i.starts_at > now() then i.cal_booking_uid end as uid from ${INTERVIEWS_TABLE} i where i.application_id = any($1::uuid[])`,
      [ids],
      client,
    );
    const interviewIds = interviews.map((row) => row.id);

    // Written down before they go, so their copies in Google Drive can still be found.
    const inDrive = await askDriveRemoval(client, ids);
    // These only point at the application, so they wouldn't go with it.
    await query(`delete from ${EMAIL_LOG_TABLE} where application_id = any($1::uuid[]) or interview_id = any($2::uuid[])`, [ids, interviewIds], client);
    await query(`delete from ${ACTIVITY_LOG_TABLE} where (entity_type = '${ENTITY}' and entity_id = any($1::text[])) or metadata->>'applicationId' = any($1::text[])`, [ids], client);
    await query(`delete from ${NOTIFICATIONS_TABLE} where substring(link from '[0-9a-f]{8}-[0-9a-f-]{27}') = any($1::text[])`, [[...ids, ...interviewIds]], client);
    await query(`delete from ${JOB_APPLICATIONS_TABLE} where id = any($1::uuid[])`, [ids], client);

    const files = rows.flatMap((row) => (row.cv_path ? [row.cv_path] : []));
    const used = await query<{ cv_path: string }>(`select cv_path from ${JOB_APPLICATIONS_TABLE} where cv_path = any($1::text[])`, [files], client);
    await logActivity(client, actor, {
      action: "delete",
      entityType: ENTITY,
      entityId: id,
      summary: `Removed one applicant for good. Reason: ${removalReasons[reason].log}`,
      metadata: { reason, applications: ids.length },
    });
    await removeObjects(privateBucket(), files.filter((path) => !used.some((row) => row.cv_path === path))).catch((error: unknown) => {
      console.error("[applicants] a removal stopped: its files couldn't be deleted", error);
      throw new ConflictError("The CV file couldn’t be deleted just now, so nothing was removed. Try again in a minute.");
    });
    return { bookings: interviews.flatMap((row) => (row.uid ? [row.uid] : [])), inDrive };
  });
  if (bookings.length) await releaseCalBookings(bookings);
  return { inDrive };
}
