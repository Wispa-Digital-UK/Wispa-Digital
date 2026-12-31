import "server-only";
import { assertNotArchived } from "@/lib/archive";
import { hiringProgressSteps } from "@/config/hiring";
import { formatDate, todayIn } from "@/lib/dates";
import { query, queryOne, transaction } from "@/lib/db";
import { ConflictError, NotFoundError, PermissionError } from "@/lib/errors";
import { applicantHref, hiringPaths } from "@/lib/hiring-links";
import { assertCan, can } from "@/lib/permissions";
import { archivedSql, listedSql } from "@/models/archive";
import { JOB_OPENINGS_TABLE } from "@/models/content";
import { OFFERS_TABLE, toOffer } from "@/models/hiring";
import { JOB_APPLICATIONS_TABLE } from "@/models/inbox";
import { ADMINS_TABLE, USERS_TABLE } from "@/models/system";
import { OFFER_OVER_SQL } from "@/models/waiting";
import { logActivity } from "@/services/activity-log";
import { notify } from "@/services/notifications";
import type { AdminActor } from "@/types/auth";
import type { Queryable } from "@/types/db";
import type { HiredResult, LockedOfferPerson, OfferAnswer, OfferListItem, OfferListRow, OfferPanel } from "@/types/offers";
import type { HiringProgress, Offer, OfferRow } from "@/types/models/hiring";
import type { OfferInput } from "@/types/validations";

/*
 * Offers to selected candidates: written by HR, approved by the job's hiring manager or an admin, then sent. Salaries
 * leave this file only for people who may see them, and never go into the activity log or a notification.
 */

const ENTITY = "job_application";

/** An admin, HR and the job's own hiring manager see salaries. Interviewers and everyone else don't. */
const seesPay = (actor: AdminActor, managerId: string | null): boolean => actor.role === "admin" || actor.role === "hr" || (managerId !== null && managerId === actor.userId);

const canApprove = (actor: AdminActor, managerId: string | null): boolean => actor.role === "admin" || (managerId !== null && managerId === actor.userId);

/** An offer `o`, as it is today: a sent one whose last day has passed has expired. */
const OFFER_COLUMNS = `o.id, o.application_id, case when ${OFFER_OVER_SQL} then 'expired' else o.status end as status, o.salary, o.currency, o.period,
  o.joining_date::text as joining_date, o.expires_on::text as expires_on, o.note, o.decline_reason, o.approved_at, o.sent_at, o.answered_at,
  o.created_at, o.updated_at, cu.name as created_by_name, au.name as approved_by_name`;

const OFFER_FROM = `${OFFERS_TABLE} o left join ${USERS_TABLE} cu on cu.id = o.created_by left join ${USERS_TABLE} au on au.id = o.approved_by`;

// --- Reads -------------------------------------------------------------------------

/** A candidate's offers, newest first, and what this person may do with them. */
export async function getOfferPanel(actor: AdminActor, applicationId: string): Promise<OfferPanel> {
  assertCan(actor, "applicants:view");
  const [person, rows] = await Promise.all([
    queryOne<{ hiring_manager_id: string | null; manager_name: string | null }>(
      `select j.hiring_manager_id, u.name as manager_name from ${JOB_APPLICATIONS_TABLE} a
       left join ${JOB_OPENINGS_TABLE} j on j.id = a.job_id left join ${USERS_TABLE} u on u.id = j.hiring_manager_id where a.id = $1`,
      [applicationId],
    ),
    query<OfferRow>(`select ${OFFER_COLUMNS} from ${OFFER_FROM} where o.application_id = $1 order by o.created_at desc`, [applicationId]),
  ]);
  const manager = person?.hiring_manager_id ?? null;
  const sees = seesPay(actor, manager);
  return {
    offers: rows.map((row) => toOffer(row, sees)),
    managerName: person?.manager_name ?? null,
    canEdit: sees && can(actor, "applicants:decide"),
    canApprove: canApprove(actor, manager),
  };
}

/**
 * The newest offer of every selected candidate, those waiting for approval first. Someone without applicant access sees
 * the ones for jobs they are the hiring manager of, so they can approve them.
 */
export async function listOffers(actor: AdminActor): Promise<OfferListItem[]> {
  const rows = await query<OfferListRow>(
    `select * from (
       select distinct on (o.application_id) ${OFFER_COLUMNS}, a.name, a.job_title, a.hiring_progress, j.hiring_manager_id, m.name as manager_name
       from ${OFFER_FROM}
       join ${JOB_APPLICATIONS_TABLE} a on a.id = o.application_id and a.status = 'selected' and ${listedSql("a")}
       left join ${JOB_OPENINGS_TABLE} j on j.id = a.job_id
       left join ${USERS_TABLE} m on m.id = j.hiring_manager_id
       where $1 or j.hiring_manager_id = $2
       order by o.application_id, o.created_at desc
     ) x order by array_position(array['draft', 'approved', 'sent', 'accepted', 'expired', 'declined'], x.status), x.expires_on
     limit 200`,
    [can(actor, "applicants:view"), actor.userId],
  );
  return rows.map((row) => ({
    ...toOffer(row, seesPay(actor, row.hiring_manager_id)),
    name: row.name,
    jobTitle: row.job_title,
    hired: row.hiring_progress === "hired",
    managerName: row.manager_name,
    canApprove: canApprove(actor, row.hiring_manager_id),
  }));
}

// --- Changes -----------------------------------------------------------------------

async function lockPerson(client: Queryable, applicationId: string): Promise<LockedOfferPerson> {
  const row = await queryOne<LockedOfferPerson>(
    `select a.id, a.name, a.job_title, a.job_id, a.status, a.hiring_progress, ${archivedSql("a")} as archived, j.hiring_manager_id, j.recruiter_id
     from ${JOB_APPLICATIONS_TABLE} a left join ${JOB_OPENINGS_TABLE} j on j.id = a.job_id where a.id = $1 for update of a`,
    [applicationId],
    client,
  );
  if (!row) throw new NotFoundError();
  assertNotArchived(row);
  return row;
}

const openOffer = async (client: Queryable, applicationId: string): Promise<Offer | null> => {
  const row = await queryOne<OfferRow>(`select ${OFFER_COLUMNS} from ${OFFER_FROM} where o.application_id = $1 and o.status in ('draft', 'approved', 'sent', 'accepted')`, [applicationId], client);
  return row && toOffer(row, true);
};

const setProgress = (client: Queryable, id: string, progress: HiringProgress) =>
  query(
    `update ${JOB_APPLICATIONS_TABLE} set hiring_progress = $2::text, hiring_progress_at = now(), hired_at = case when $2::text = 'hired' then now() end, late_reminded_at = null where id = $1`,
    [id, progress],
    client,
  );

const log = (client: Queryable, actor: AdminActor, person: LockedOfferPerson, summary: string, metadata: Record<string, string> = {}) =>
  logActivity(client, actor, { action: "status", entityType: ENTITY, entityId: person.id, summary: `${person.name} (${person.job_title}): ${summary}`, metadata: { progress: true, ...metadata } });

/** Who approves this job's offers: its hiring manager, or every admin while it has none. */
async function approvers(client: Queryable, managerId: string | null): Promise<string[]> {
  if (managerId) return [managerId];
  const rows = await query<{ user_id: string }>(`select user_id from ${ADMINS_TABLE} where role = 'admin' and status = 'active'`, [], client);
  return rows.map((row) => row.user_id);
}

/**
 * Writes a candidate's offer, or changes it, and asks for approval. A change always needs a new approval. Changing one
 * that was already sent ends it and starts another, so what was sent stays on record.
 */
export async function saveOffer(actor: AdminActor, applicationId: string, input: OfferInput): Promise<void> {
  assertCan(actor, "applicants:decide");
  await transaction(async (client) => {
    const person = await lockPerson(client, applicationId);
    if (!seesPay(actor, person.hiring_manager_id)) throw new PermissionError();
    if (person.status !== "selected") throw new ConflictError(`Select ${person.name} first. Offers are for selected candidates.`);
    if (person.hiring_progress === "hired") throw new ConflictError(`${person.name} is hired already.`);
    if (input.expiresOn < todayIn()) throw new ConflictError("The last day to answer has passed. Pick a later one.", "expiresOn");
    const open = await openOffer(client, applicationId);
    if (open?.status === "accepted") throw new ConflictError(`${person.name} has accepted this offer, so it can’t be changed.`);
    const values = [input.salary, input.currency, input.period, input.joiningDate, input.expiresOn, input.note, actor.userId];
    if (open?.status === "draft" || open?.status === "approved") {
      await query(
        `update ${OFFERS_TABLE} set salary = $2, currency = $3, period = $4, joining_date = $5, expires_on = $6, note = $7, created_by = $8,
           status = 'draft', approved_by = null, approved_at = null where id = $1`,
        [open.id, ...values],
        client,
      );
    } else {
      if (open) await query(`update ${OFFERS_TABLE} set status = 'expired', answered_at = now() where id = $1`, [open.id], client);
      await query(
        `insert into ${OFFERS_TABLE} (application_id, salary, currency, period, joining_date, expires_on, note, created_by) values ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [applicationId, ...values],
        client,
      );
    }
    await setProgress(client, applicationId, "offer_pending");
    await log(client, actor, person, open ? "Offer changed, waiting for approval" : "Offer written, waiting for approval");
    await notify(
      client,
      { userIds: await approvers(client, person.hiring_manager_id), except: actor.userId },
      { type: "application", title: `Approve the offer for ${person.name}`, message: `${person.job_title} · written by ${actor.name}`, link: hiringPaths.offers },
    );
  });
}

/** Approves an offer as it was read: `version` is when it last changed, so nobody approves a salary they haven't seen. */
export async function approveOffer(actor: AdminActor, applicationId: string, version: string): Promise<void> {
  await transaction(async (client) => {
    const person = await lockPerson(client, applicationId);
    if (!canApprove(actor, person.hiring_manager_id)) throw new PermissionError();
    const open = await openOffer(client, applicationId);
    if (open?.status !== "draft") throw new ConflictError("This offer isn’t waiting for approval any more. Reload the page.");
    if (open.updatedAt.toISOString() !== version) throw new ConflictError("This offer was changed since you opened it. Reload the page and read it again.");
    await query(`update ${OFFERS_TABLE} set status = 'approved', approved_by = $2, approved_at = now() where id = $1`, [open.id, actor.userId], client);
    await log(client, actor, person, "Offer approved");
    const writer = await queryOne<{ created_by: string | null }>(`select created_by from ${OFFERS_TABLE} where id = $1`, [open.id], client);
    const people = [writer?.created_by, person.recruiter_id].filter((id): id is string => Boolean(id));
    await notify(
      client,
      { userIds: [...new Set(people)], except: actor.userId },
      { type: "application", title: `Offer approved: ${person.name}`, message: `${person.job_title} · you can send it now`, link: applicantHref(applicationId) },
    );
  });
}

/** Refuses an offer email before it goes, unless there is an approved offer behind it. */
export async function assertOfferReady(applicationId: string, name: string): Promise<void> {
  const row = await queryOne<{ status: Offer["status"] }>(
    `select case when ${OFFER_OVER_SQL} then 'expired' else o.status end as status from ${OFFERS_TABLE} o where o.application_id = $1 order by o.created_at desc limit 1`,
    [applicationId],
  );
  if (row?.status === "approved" || row?.status === "sent") return;
  throw new ConflictError(row?.status === "draft" ? `The offer for ${name} isn’t approved yet, so it can’t be sent.` : `Write an offer for ${name} and have it approved first.`);
}

/** Inside the caller's transaction, when an approved offer has gone to the candidate. Does nothing for one sent already. */
export async function markSent(client: Queryable, actor: AdminActor, applicationId: string): Promise<boolean> {
  const person = await lockPerson(client, applicationId);
  const open = await openOffer(client, applicationId);
  if (open?.status !== "approved") return false;
  await query(`update ${OFFERS_TABLE} set status = 'sent', sent_at = now() where id = $1`, [open.id], client);
  await setProgress(client, applicationId, "offer_sent");
  await log(client, actor, person, hiringProgressSteps.offer_sent.label);
  return true;
}

/** For an offer given another way than our email, such as a printed letter. */
export async function markOfferSent(actor: AdminActor, applicationId: string): Promise<void> {
  assertCan(actor, "applicants:decide");
  const sent = await transaction((client) => markSent(client, actor, applicationId));
  if (!sent) throw new ConflictError("Only an approved offer can be marked as sent. Reload the page.");
}

/** What the candidate said to a sent offer. A no keeps their reason. */
export async function answerOffer(actor: AdminActor, applicationId: string, answer: OfferAnswer, reason: string | null): Promise<void> {
  assertCan(actor, "applicants:decide");
  await transaction(async (client) => {
    const person = await lockPerson(client, applicationId);
    const open = await openOffer(client, applicationId);
    if (open?.status === "expired" && answer === "accepted") {
      throw new ConflictError(`This offer ran out on ${formatDate(open.expiresOn)}. Change its last day and have it approved again first.`);
    }
    if (open?.status !== "sent" && open?.status !== "expired") throw new ConflictError("This offer isn’t waiting for an answer. Reload the page.");
    await query(`update ${OFFERS_TABLE} set status = $2, answered_at = now(), decline_reason = $3 where id = $1`, [open.id, answer, answer === "declined" ? reason : null], client);
    const progress = answer === "accepted" ? "offer_accepted" : "offer_declined";
    await setProgress(client, applicationId, progress);
    await log(client, actor, person, hiringProgressSteps[progress].label, answer === "declined" && reason ? { reason } : {});
    await notify(
      client,
      { permission: "applicants:view", except: actor.userId },
      { type: "application", title: `${person.name}: ${hiringProgressSteps[progress].label}`, message: person.job_title, link: applicantHref(applicationId) },
    );
  });
}

/** Marks someone who accepted as hired, which fills one of the job's positions. Says how many are left; nothing closes by itself. */
export async function markHired(actor: AdminActor, applicationId: string): Promise<HiredResult> {
  assertCan(actor, "applicants:decide");
  return transaction(async (client) => {
    const person = await lockPerson(client, applicationId);
    if (person.status !== "selected" || person.hiring_progress !== "offer_accepted") throw new ConflictError(`${person.name} needs an accepted offer before being marked as hired.`);
    await setProgress(client, applicationId, "hired");
    await log(client, actor, person, hiringProgressSteps.hired.label);
    await notify(
      client,
      { permission: "applicants:view", except: actor.userId },
      { type: "application", title: `${person.name}: ${hiringProgressSteps.hired.label}`, message: person.job_title, link: applicantHref(applicationId) },
    );
    const job = person.job_id
      ? await queryOne<{ title: string; left: number }>(
          `select j.title, greatest(j.positions_count - (select count(*) from ${JOB_APPLICATIONS_TABLE} a where a.job_id = j.id and a.hiring_progress = 'hired'), 0)::int as left
           from ${JOB_OPENINGS_TABLE} j where j.id = $1`,
          [person.job_id],
          client,
        )
      : null;
    return { name: person.name, jobTitle: job?.title ?? null, left: job?.left ?? null };
  });
}

/** Puts right someone marked as hired by mistake: they are back to having accepted, and the position is open again. */
export async function undoHired(actor: AdminActor, applicationId: string, reason: string): Promise<void> {
  assertCan(actor, "applicants:decide");
  await transaction(async (client) => {
    const person = await lockPerson(client, applicationId);
    if (person.hiring_progress !== "hired") throw new ConflictError(`${person.name} isn’t marked as hired.`);
    await setProgress(client, applicationId, "offer_accepted");
    await log(client, actor, person, `Not hired after all: ${reason}`, { reason });
  });
}
