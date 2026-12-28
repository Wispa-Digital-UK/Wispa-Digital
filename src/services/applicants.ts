import "server-only";
import { ADMIN_PAGE_SIZE } from "@/config/admin-nav";
import { atsStages } from "@/config/ats";
import { hiringProgressSteps } from "@/config/hiring";
import { DEFAULT_TIME_ZONE } from "@/config/time";
import { getPool, query, queryOne, transaction } from "@/lib/db";
import { ConflictError, NotFoundError, PermissionError } from "@/lib/errors";
import { applicantHref, applicantsHref, hiringPaths } from "@/lib/hiring-links";
import { assertCan, can } from "@/lib/permissions";
import { privateBucket, removeObjects, signedDownloadUrl, signedViewUrl } from "@/lib/storage";
import { plural } from "@/lib/text";
import { JOB_OPENINGS_TABLE } from "@/models/content";
import { EMAIL_LOG_TABLE } from "@/models/email";
import { DEPARTMENTS_TABLE, HR_DOCUMENTS_TABLE, INTERVIEW_FEEDBACK_TABLE, INTERVIEWS_TABLE } from "@/models/hiring";
import { APPLICATION_NOTES_TABLE, JOB_APPLICATIONS_TABLE, toApplication, toRecordNote } from "@/models/inbox";
import { CV_SCREENING_TASKS_TABLE, CV_SCREENINGS_TABLE } from "@/models/screening";
import { ACTIVITY_LOG_TABLE, toActivityEntry, USERS_TABLE } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import { releaseCalBookings } from "@/services/cal-interviews";
import { notify } from "@/services/notifications";
import { searchPatterns } from "@/services/search";
import type { AdminActor, Permission } from "@/types/auth";
import type { Paginated } from "@/types/content";
import type { CountRow, Queryable } from "@/types/db";
import type { ApplicantFilters, ApplicantListItem, ApplicantListRow, CurrentApplication, SelectedApplicant, SelectedApplicantRow, ShortlistedApplicant, ShortlistedApplicantRow, StageMove } from "@/types/hiring";
import type { ApplicantSort, ApplicationSource, HiringProgress } from "@/types/models/hiring";
import { APPLICATION_STATUSES, type Application, type ApplicationRow, type ApplicationStatus, type RecordNote, type RecordNoteRow } from "@/types/models/inbox";
import type { ActivityEntry, ActivityRow } from "@/types/models/system";
import type { ApplicationCounts, EntityOption } from "@/types/services";

const ENTITY = "job_application";

/** How many cards each board column shows; the rest are a click away in that stage's list. */
const BOARD_COLUMN_LIMIT = 40;

/** Selected and rejected are decisions: moving someone into or out of them needs `applicants:decide`. */
const DECISIONS: readonly ApplicationStatus[] = ["selected", "rejected"];

/**
 * Every applicant read: the application, who moved it last, its notes, its job's department and the rejection email,
 * if one went. The job is joined by id, so a general application (no job) still shows.
 */
export const selectApplication = `
  select a.*, u.name as status_changed_by_name,
    (select count(*)::int from ${APPLICATION_NOTES_TABLE} n where n.application_id = a.id) as note_count,
    d.id as department_id, d.name as department_name, d.color as department_color, j.location as job_location,
    re.status as rejection_email_status, coalesce(re.last_attempt_at, re.created_at) as rejection_emailed_at
  from ${JOB_APPLICATIONS_TABLE} a
  left join ${USERS_TABLE} u on u.id = a.status_changed_by
  left join ${JOB_OPENINGS_TABLE} j on j.id = a.job_id
  left join ${DEPARTMENTS_TABLE} d on d.id = j.department_id
  left join ${EMAIL_LOG_TABLE} re on re.id = a.rejection_email_id`;

/** The filters as where clauses on `a` (applications) and `j` (their job). Days are calendar days in London. */
export function applicantWhere(filters: ApplicantFilters, params: unknown[], withStatus = true): string {
  const where: string[] = [];
  const add = (sql: (n: number) => string, value: unknown) => {
    params.push(value);
    where.push(sql(params.length));
  };
  if (filters.q) add((n) => `concat_ws(' ', a.name, a.email) ilike all ($${n})`, searchPatterns(filters.q));
  if (filters.department) add((n) => `j.department_id = $${n}`, filters.department);
  if (filters.job) add((n) => `a.job_id = $${n}`, filters.job);
  if (withStatus && filters.status) add((n) => `a.status = $${n}`, filters.status);
  if (filters.from) add((n) => `a.created_at >= ($${n}::date)::timestamp at time zone '${DEFAULT_TIME_ZONE}'`, filters.from);
  if (filters.to) add((n) => `a.created_at < ($${n}::date + 1)::timestamp at time zone '${DEFAULT_TIME_ZONE}'`, filters.to);
  if (filters.rating) add((n) => `a.rating >= $${n}`, filters.rating);
  return where.length ? `where ${where.join(" and ")}` : "";
}

const emptyCounts = (): ApplicationCounts =>
  ({ ...Object.fromEntries(APPLICATION_STATUSES.map((status) => [status, 0])), all: 0 }) as ApplicationCounts;

// --- Reads -------------------------------------------------------------------------

/** Best or lowest CV match first; people without a score go last either way. */
const SORT_SQL: Record<ApplicantSort, string> = {
  match: "r.score desc nulls last, a.created_at desc",
  "match-low": "r.score asc nulls last, a.created_at desc",
};

/** One page of applicants under the filters with their CV match, newest first unless sorted by it. */
export async function listApplications(actor: AdminActor, filters: ApplicantFilters, page: number): Promise<Paginated<ApplicantListItem>> {
  assertCan(actor, "applicants:view");
  const params: unknown[] = [];
  const where = applicantWhere(filters, params);
  const offset = (page - 1) * ADMIN_PAGE_SIZE;
  const [rows, count] = await Promise.all([
    query<ApplicantListRow>(
      `with page as (
         select a.id, r.score, row_number() over (order by ${filters.sort ? SORT_SQL[filters.sort] : "a.created_at desc"}, a.id) as place
         from ${JOB_APPLICATIONS_TABLE} a
         left join ${JOB_OPENINGS_TABLE} j on j.id = a.job_id
         left join ${CV_SCREENINGS_TABLE} r on r.application_id = a.id and r.latest
         ${where} order by place limit ${ADMIN_PAGE_SIZE} offset ${offset}
       )
       select base.*, page.score, coalesce(t.status in ('queued', 'checking'), false) as checking
       from (${selectApplication} where a.id in (select id from page)) base
       join page on page.id = base.id
       left join ${CV_SCREENING_TASKS_TABLE} t on t.application_id = base.id
       order by page.place`,
      params,
    ),
    queryOne<CountRow>(`select count(*)::int as total from ${JOB_APPLICATIONS_TABLE} a left join ${JOB_OPENINGS_TABLE} j on j.id = a.job_id ${where}`, params),
  ]);
  return { items: rows.map((row) => ({ ...toApplication(row), score: row.score, checking: row.checking })), total: count?.total ?? 0, page, pageSize: ADMIN_PAGE_SIZE };
}

/** Applicants per stage under the filters other than the stage, for the stage tiles. */
export async function countApplicationsByStatus(actor: AdminActor, filters: ApplicantFilters = {}): Promise<ApplicationCounts> {
  assertCan(actor, "applicants:view");
  const params: unknown[] = [];
  const where = applicantWhere(filters, params, false);
  const rows = await query<{ status: ApplicationStatus; total: number }>(
    `select a.status, count(*)::int as total from ${JOB_APPLICATIONS_TABLE} a left join ${JOB_OPENINGS_TABLE} j on j.id = a.job_id
     ${where} group by a.status`,
    params,
  );
  const counts = emptyCounts();
  for (const row of rows) {
    counts[row.status] = row.total;
    counts.all += row.total;
  }
  return counts;
}

/** The newest applicants in every stage, for the board. */
export async function listApplicationBoard(actor: AdminActor, filters: ApplicantFilters = {}): Promise<Record<ApplicationStatus, Application[]>> {
  assertCan(actor, "applicants:view");
  const params: unknown[] = [];
  const where = applicantWhere(filters, params, false);
  const rows = await query<ApplicationRow>(
    `select * from (
       select ranked.*, row_number() over (partition by ranked.status order by ranked.created_at desc) as position
       from (${selectApplication} ${where}) ranked
     ) board where position <= ${BOARD_COLUMN_LIMIT}
     order by created_at desc`,
    params,
  );
  const board = Object.fromEntries(APPLICATION_STATUSES.map((status) => [status, [] as Application[]])) as Record<ApplicationStatus, Application[]>;
  for (const row of rows) board[row.status].push(toApplication(row));
  return board;
}

/** The newest applications, for the dashboards. */
export async function listRecentApplications(actor: AdminActor, limit: number): Promise<Application[]> {
  assertCan(actor, "applicants:view");
  const rows = await query<ApplicationRow>(`${selectApplication} order by a.created_at desc limit $1`, [limit]);
  return rows.map(toApplication);
}

export async function getApplication(actor: AdminActor, id: string): Promise<Application | null> {
  assertCan(actor, "applicants:view");
  const row = await queryOne<ApplicationRow>(`${selectApplication} where a.id = $1`, [id]);
  return row ? toApplication(row) : null;
}

/**
 * The Shortlisted workspace: people worth a conversation, with whether an interview is booked yet. Longest-waiting
 * first, so nobody shortlisted a week ago is forgotten.
 */
export async function listShortlisted(actor: AdminActor, filters: ApplicantFilters): Promise<ShortlistedApplicant[]> {
  assertCan(actor, "applicants:view");
  const params: unknown[] = [];
  const where = applicantWhere({ ...filters, status: "shortlisted" }, params);
  const rows = await query<ShortlistedApplicantRow>(
    `select base.*,
       (select json_build_object('id', i.id, 'startsAt', i.starts_at, 'round', i.round_number, 'status', i.status, 'confirmation', i.confirmation_status)
        from ${INTERVIEWS_TABLE} i where i.application_id = base.id and i.status in ('scheduled', 'rescheduled')
        order by i.starts_at limit 1) as next_interview,
       (select count(*)::int from ${INTERVIEWS_TABLE} i where i.application_id = base.id and i.status = 'completed') as completed_interviews
     from (${selectApplication} ${where}) base
     order by base.shortlisted_at nulls last, base.created_at
     limit 200`,
    params,
  );
  return rows.map((row) => ({
    ...toApplication(row),
    nextInterview: row.next_interview ? { ...row.next_interview, startsAt: new Date(row.next_interview.startsAt) } : null,
    completedInterviews: row.completed_interviews,
  }));
}

/** The Selected workspace: each candidate's interview feedback in brief, their documents and their last offer email. */
export async function listSelected(actor: AdminActor, filters: ApplicantFilters): Promise<SelectedApplicant[]> {
  assertCan(actor, "applicants:view");
  const params: unknown[] = [];
  const where = applicantWhere({ ...filters, status: "selected" }, params);
  const rows = await query<SelectedApplicantRow>(
    `select base.*,
       (select round(avg(f.rating), 1)::float from ${INTERVIEW_FEEDBACK_TABLE} f join ${INTERVIEWS_TABLE} i on i.id = f.interview_id
        where i.application_id = base.id) as feedback_rating,
       (select count(*)::int from ${INTERVIEW_FEEDBACK_TABLE} f join ${INTERVIEWS_TABLE} i on i.id = f.interview_id
        where i.application_id = base.id) as feedback_count,
       (select count(*)::int from ${INTERVIEW_FEEDBACK_TABLE} f join ${INTERVIEWS_TABLE} i on i.id = f.interview_id
        where i.application_id = base.id and f.recommendation in ('strong_hire', 'hire')) as hire_votes,
       (select count(*)::int from ${HR_DOCUMENTS_TABLE} doc where doc.application_id = base.id) as document_count,
       (select json_build_object('id', e.id, 'status', e.status, 'at', coalesce(e.last_attempt_at, e.created_at))
        from ${EMAIL_LOG_TABLE} e where e.application_id = base.id and e.template_key = 'offer'
        order by e.created_at desc limit 1) as offer_email
     from (${selectApplication} ${where}) base
     order by base.selected_at desc nulls last, base.created_at desc
     limit 200`,
    params,
  );
  return rows.map((row) => ({
    ...toApplication(row),
    feedbackRating: row.feedback_rating,
    feedbackCount: row.feedback_count,
    hireVotes: row.hire_votes,
    documentCount: row.document_count,
    offerEmail: row.offer_email ? { ...row.offer_email, at: new Date(row.offer_email.at) } : null,
  }));
}

/** The Rejected workspace: newest decisions first, each with the stage reached and whether the candidate was told. */
export async function listRejected(actor: AdminActor, filters: ApplicantFilters, page: number): Promise<Paginated<Application>> {
  assertCan(actor, "applicants:view");
  const params: unknown[] = [];
  const where = applicantWhere({ ...filters, status: "rejected" }, params);
  const offset = (page - 1) * ADMIN_PAGE_SIZE;
  const [rows, count] = await Promise.all([
    query<ApplicationRow>(`${selectApplication} ${where} order by a.rejected_at desc nulls last, a.created_at desc limit ${ADMIN_PAGE_SIZE} offset ${offset}`, params),
    queryOne<CountRow>(`select count(*)::int as total from ${JOB_APPLICATIONS_TABLE} a left join ${JOB_OPENINGS_TABLE} j on j.id = a.job_id ${where}`, params),
  ]);
  return { items: rows.map(toApplication), total: count?.total ?? 0, page, pageSize: ADMIN_PAGE_SIZE };
}

/** Everything that happened to an applicant, newest first: stage moves, notes, emails, interviews and their documents. */
export async function getApplicantHistory(actor: AdminActor, id: string, limit = 60): Promise<ActivityEntry[]> {
  assertCan(actor, "applicants:view");
  const rows = await query<ActivityRow>(
    `select * from ${ACTIVITY_LOG_TABLE}
     where (entity_type = '${ENTITY}' and entity_id = $1)
        or (entity_type in ('interview', 'hr_document') and metadata->>'applicationId' = $1)
     order by created_at desc limit ${limit}`,
    [id],
  );
  return rows.map(toActivityEntry);
}

export async function listApplicationNotes(actor: AdminActor, applicationId: string): Promise<RecordNote[]> {
  assertCan(actor, "applicants:view");
  const rows = await query<RecordNoteRow>(
    `select n.id, n.author_id, n.body, n.created_at, u.name as author_name
     from ${APPLICATION_NOTES_TABLE} n left join ${USERS_TABLE} u on u.id = n.author_id
     where n.application_id = $1 order by n.created_at`,
    [applicationId],
  );
  return rows.map(toRecordNote);
}

/** Signed, 5-minute link that opens a PDF CV in the browser; null for Word files, which only download. */
export async function getApplicationCvPreviewUrl(actor: AdminActor, application: Pick<Application, "cvPath">): Promise<string | null> {
  assertCan(actor, "applicants:view");
  if (!application.cvPath || !/\.pdf$/i.test(application.cvPath)) return null;
  return signedViewUrl(privateBucket(), application.cvPath);
}

/** Signed, 10-minute download link for the applicant's CV. */
export async function getApplicationCvUrl(actor: AdminActor, application: Pick<Application, "cvPath" | "cvFilename">): Promise<string | null> {
  assertCan(actor, "applicants:view");
  if (!application.cvPath) return null;
  return signedDownloadUrl(privateBucket(), application.cvPath, application.cvFilename ?? "cv");
}

// --- Stage changes -------------------------------------------------------------------

/** What moving between two stages needs: a decision (into or out of selected or rejected) needs `decide`. */
const permissionFor = (from: ApplicationStatus, to: ApplicationStatus): Permission =>
  DECISIONS.includes(from) || DECISIONS.includes(to) ? "applicants:decide" : "applicants:edit";

/**
 * Moves one locked application to `to`, keeping its decision fields true to the stage: when it was shortlisted,
 * selected or rejected, the stage a rejected applicant had reached and why, and hiring progress only while selected.
 * Leaving rejected clears the rejection (the log keeps it). Returns false when it was already there.
 */
async function applyStage(
  client: Queryable,
  actor: AdminActor,
  current: CurrentApplication,
  to: ApplicationStatus,
  reason: string | null,
  action: "status" | "reopen",
): Promise<boolean> {
  if (current.status === to) return false;
  await query(
    `update ${JOB_APPLICATIONS_TABLE} set
       status = $2, status_changed_by = $3, status_changed_at = now(),
       shortlisted_at = case when $2 = 'shortlisted' then now() else shortlisted_at end,
       selected_at = case when $2 = 'selected' then now() else selected_at end,
       rejected_at = case when $2 = 'rejected' then now() else null end,
       rejected_from = case when $2 = 'rejected' then $4 else null end,
       rejection_reason = case when $2 = 'rejected' then $5 else null end,
       rejection_email_id = case when $2 = 'rejected' then rejection_email_id else null end,
       hiring_progress = case when $2 = 'selected' then 'selected' else null end,
       hiring_progress_at = case when $2 = 'selected' then now() else null end,
       hired_at = null
     where id = $1`,
    [current.id, to, actor.userId, current.status, reason],
    client,
  );
  const leaving = current.status === "rejected" && current.rejection_reason ? ` (it had been turned down: ${current.rejection_reason})` : "";
  await logActivity(client, actor, {
    action,
    entityType: ENTITY,
    entityId: current.id,
    summary: `Moved ${current.name} (${current.job_title}) from ${atsStages[current.status].label} to ${atsStages[to].label}${leaving}`,
    metadata: { from: current.status, to, ...(reason ? { reason } : {}) },
  });
  return true;
}

const lockApplications = (client: Queryable, ids: string[]) =>
  query<CurrentApplication>(
    `select id, name, job_title, status, rejected_from, rejection_reason from ${JOB_APPLICATIONS_TABLE} where id = any($1::uuid[]) order by id for update`,
    [ids],
    client,
  );

/**
 * Moves an applicant to another stage. Selecting or rejecting (and undoing either) needs `applicants:decide`; a
 * reason can be given when rejecting. With `from`, someone who has left that stage since the page was opened stays
 * where they are. Everyone who can see applicants is told, except whoever did it.
 */
export async function setApplicationStatus(actor: AdminActor, id: string, to: ApplicationStatus, { reason = null, from }: StageMove = {}): Promise<void> {
  assertCan(actor, "applicants:edit");
  await transaction(async (client) => {
    const [current] = await lockApplications(client, [id]);
    if (!current) throw new NotFoundError();
    if (from && current.status !== from && current.status !== to) {
      throw new ConflictError(`${current.name} is in ${atsStages[current.status].label} now, so nothing was changed. Reload the page.`);
    }
    assertCan(actor, permissionFor(current.status, to));
    if (!(await applyStage(client, actor, current, to, reason, "status"))) return;
    await notify(
      client,
      { permission: "applicants:view", except: actor.userId },
      { type: "application", title: `${current.name}: ${atsStages[to].label}`, message: `${current.job_title} · moved by ${actor.name}`, link: applicantHref(id) },
    );
  });
}

/**
 * Inside the caller's transaction, when an interview is booked: a new or shortlisted applicant moves to Interviewing.
 * Booking the interview is what allows it; no other stage changes.
 */
export async function markInterviewing(client: Queryable, actor: AdminActor, id: string): Promise<void> {
  const [current] = await lockApplications(client, [id]);
  if (current && (current.status === "new" || current.status === "shortlisted")) await applyStage(client, actor, current, "interviewing", null, "status");
}

/** Where a stage's people are listed: its own workspace, or the applicant list filtered to it. */
const stageListHref = (status: ApplicationStatus): string =>
  status === "shortlisted" || status === "selected" || status === "rejected" ? hiringPaths[status] : applicantsHref({ status });

/**
 * Moves several applicants to one stage in one go; those already there are left alone. With `from`, only people in that
 * stage move, so shortlisting a page never pulls someone back from their interviews. Returns how many moved.
 */
export async function bulkSetApplicationStatus(actor: AdminActor, ids: string[], to: ApplicationStatus, from?: ApplicationStatus): Promise<number> {
  assertCan(actor, "applicants:edit");
  return transaction(async (client) => {
    const locked = await lockApplications(client, ids);
    if (locked.length === 0) throw new NotFoundError();
    const rows = from ? locked.filter((row) => row.status === from) : locked;
    for (const row of rows) assertCan(actor, permissionFor(row.status, to));
    let moved = 0;
    for (const row of rows) if (await applyStage(client, actor, row, to, null, "status")) moved += 1;
    if (moved) {
      await notify(
        client,
        { permission: "applicants:view", except: actor.userId },
        { type: "application", title: `${plural(moved, "applicant")} moved to ${atsStages[to].label}`, message: `By ${actor.name}`, link: stageListHref(to) },
      );
    }
    return moved;
  });
}

/** Puts a rejected applicant back in the stage they had reached (new, if that wasn't recorded). */
export async function reopenApplication(actor: AdminActor, id: string): Promise<ApplicationStatus> {
  assertCan(actor, "applicants:decide");
  return transaction(async (client) => {
    const [current] = await lockApplications(client, [id]);
    if (!current) throw new NotFoundError();
    if (current.status !== "rejected") throw new ConflictError(`${current.name} isn’t rejected, so there is nothing to reopen.`);
    const to = current.rejected_from ?? "new";
    await applyStage(client, actor, current, to, null, "reopen");
    await notify(
      client,
      { permission: "applicants:view", except: actor.userId },
      { type: "application", title: `${current.name} is back in ${atsStages[to].label}`, message: `${current.job_title} · reopened by ${actor.name}`, link: applicantHref(id) },
    );
    return to;
  });
}

/** The internal reason for a rejection. It is never shown or sent to the candidate. */
export async function setRejectionReason(actor: AdminActor, id: string, reason: string | null): Promise<void> {
  assertCan(actor, "applicants:decide");
  await transaction(async (client) => {
    const row = await queryOne<{ name: string }>(
      `update ${JOB_APPLICATIONS_TABLE} set rejection_reason = $2 where id = $1 and status = 'rejected' returning name`,
      [id, reason],
      client,
    );
    if (!row) throw new ConflictError("Only a rejected applicant has a rejection reason.");
    await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: id, summary: `Updated the rejection reason for ${row.name}` });
  });
}

/**
 * Moves a selected candidate along: offer pending, sent, accepted, hired or declined. Only selected candidates have
 * progress. Marking hired records when; everyone who can see applicants hears about a hire or a declined offer.
 */
export async function setHiringProgress(actor: AdminActor, id: string, progress: HiringProgress): Promise<void> {
  assertCan(actor, "applicants:decide");
  await transaction(async (client) => {
    const row = await queryOne<{ name: string; job_title: string; status: ApplicationStatus; hiring_progress: HiringProgress | null }>(
      `select name, job_title, status, hiring_progress from ${JOB_APPLICATIONS_TABLE} where id = $1 for update`,
      [id],
      client,
    );
    if (!row) throw new NotFoundError();
    if (row.status !== "selected") throw new ConflictError(`Select ${row.name} first: only selected candidates have hiring progress.`);
    if (row.hiring_progress === progress) return;
    await query(
      `update ${JOB_APPLICATIONS_TABLE} set hiring_progress = $2, hiring_progress_at = now(),
         hired_at = case when $2 = 'hired' then now() else null end
       where id = $1`,
      [id, progress],
      client,
    );
    const label = hiringProgressSteps[progress].label;
    await logActivity(client, actor, {
      action: "status",
      entityType: ENTITY,
      entityId: id,
      summary: `${row.name} (${row.job_title}): ${label}`,
      metadata: { from: row.hiring_progress, to: progress, progress: true },
    });
    if (progress === "hired" || progress === "offer_declined" || progress === "offer_accepted") {
      await notify(
        client,
        { permission: "applicants:view", except: actor.userId },
        { type: "application", title: `${row.name}: ${label}`, message: row.job_title, link: applicantHref(id) },
      );
    }
  });
}

/** Corrects where a candidate came from. */
export async function setApplicationSource(actor: AdminActor, id: string, source: ApplicationSource): Promise<void> {
  assertCan(actor, "applicants:edit");
  const row = await queryOne<{ id: string }>(`update ${JOB_APPLICATIONS_TABLE} set source = $2 where id = $1 returning id`, [id, source]);
  if (!row) throw new NotFoundError();
}

/** A 1–5 rating, or null to clear it. */
export async function setApplicationRating(actor: AdminActor, id: string, rating: number | null): Promise<void> {
  assertCan(actor, "applicants:edit");
  const row = await queryOne<{ id: string }>(`update ${JOB_APPLICATIONS_TABLE} set rating = $2 where id = $1 returning id`, [id, rating]);
  if (!row) throw new NotFoundError();
}

/**
 * Notes in the history that someone opened a WhatsApp chat with the candidate. The message is written and sent in
 * their own WhatsApp, so this records the start, not that it went.
 */
export async function noteWhatsAppMessage(actor: AdminActor, id: string): Promise<void> {
  if (!can(actor, "applicants:edit") && !can(actor, "interviews:edit")) throw new PermissionError();
  const application = await queryOne<{ name: string }>(`select name from ${JOB_APPLICATIONS_TABLE} where id = $1`, [id]);
  if (!application) throw new NotFoundError();
  await logActivity(getPool(), actor, { action: "whatsapp", entityType: ENTITY, entityId: id, summary: `Opened a WhatsApp chat with ${application.name}` });
}

// --- Notes -----------------------------------------------------------------------

export async function addApplicationNote(actor: AdminActor, applicationId: string, body: string): Promise<void> {
  assertCan(actor, "applicants:edit");
  await transaction(async (client) => {
    const application = await queryOne<{ name: string }>(`select name from ${JOB_APPLICATIONS_TABLE} where id = $1`, [applicationId], client);
    if (!application) throw new NotFoundError();
    await client.query(`insert into ${APPLICATION_NOTES_TABLE} (application_id, author_id, body) values ($1, $2, $3)`, [
      applicationId,
      actor.userId,
      body,
    ]);
    await logActivity(client, actor, { action: "note", entityType: ENTITY, entityId: applicationId, summary: `Added a note on ${application.name}` });
  });
}

/** Authors can delete their own notes; admins can delete any. */
export async function deleteApplicationNote(actor: AdminActor, noteId: string): Promise<void> {
  assertCan(actor, "applicants:edit");
  const row = await queryOne<{ id: string }>(
    `delete from ${APPLICATION_NOTES_TABLE} where id = $1 and (author_id = $2 or $3) returning id`,
    [noteId, actor.userId, actor.role === "admin"],
  );
  if (!row) throw new NotFoundError();
}

// --- Deleting ----------------------------------------------------------------------

/** Deletes applications with their notes, interviews and CVs; their HR documents stay, unlinked. */
export async function deleteApplications(actor: AdminActor, ids: string[]): Promise<number> {
  assertCan(actor, "applicants:delete");
  const { paths, deleted, bookings } = await transaction(async (client) => {
    const upcoming = await query<{ uid: string }>(
      `select cal_booking_uid as uid from ${INTERVIEWS_TABLE}
       where application_id = any($1::uuid[]) and cal_booking_uid is not null and status in ('scheduled', 'rescheduled') and starts_at > now()`,
      [ids],
      client,
    );
    const rows = await query<{ id: string; name: string; job_title: string; cv_path: string | null }>(
      `delete from ${JOB_APPLICATIONS_TABLE} where id = any($1::uuid[]) returning id, name, job_title, cv_path`,
      [ids],
      client,
    );
    if (rows.length === 0) throw new NotFoundError();
    for (const row of rows) {
      await logActivity(client, actor, { action: "delete", entityType: ENTITY, entityId: row.id, summary: `Deleted application from ${row.name} (${row.job_title})` });
    }
    return { paths: rows.flatMap((row) => (row.cv_path ? [row.cv_path] : [])), deleted: rows.length, bookings: upcoming.map((row) => row.uid) };
  });
  if (bookings.length) await releaseCalBookings(bookings);
  if (paths.length) await removeObjects(privateBucket(), paths).catch((error) => console.error("[applicants] CV cleanup failed", error));
  return deleted;
}

export const deleteApplication = (actor: AdminActor, id: string) => deleteApplications(actor, [id]);

/** Applicants as "Name · Job" choices, newest first, for tying an HR file to a candidate. Empty without applicant access. */
export async function listApplicantOptions(actor: AdminActor): Promise<EntityOption[]> {
  if (!can(actor, "applicants:view")) return [];
  const rows = await query<{ id: string; name: string; job_title: string }>(
    `select id, name, job_title from ${JOB_APPLICATIONS_TABLE} order by created_at desc limit 500`,
  );
  return rows.map((row) => ({ id: row.id, label: `${row.name} · ${row.job_title}` }));
}
