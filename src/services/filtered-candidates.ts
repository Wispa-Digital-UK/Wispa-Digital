import "server-only";
import { ADMIN_PAGE_SIZE } from "@/config/admin-nav";
import { query, queryOne, transaction } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { listedSql } from "@/models/archive";
import { JOB_OPENINGS_TABLE } from "@/models/content";
import { COMING_UP_SQL } from "@/lib/interviews";
import { INTERVIEWS_TABLE, JOB_SCREENING_TABLE } from "@/models/hiring";
import { JOB_APPLICATIONS_TABLE } from "@/models/inbox";
import { BEST_FIRST_SQL, BETTER_JOB_SQL, CURRENT_SCORING_SQL, CV_SCREENING_TASKS_TABLE, CV_SCREENING_WORKER_TABLE, CV_SCREENINGS_TABLE, DISAGREES_SQL, OUTDATED_SQL, SUGGESTION_SQL, toFilteredCandidate } from "@/models/screening";
import { logActivity } from "@/services/activity-log";
import { applicantWhere, selectApplication } from "@/services/applicants";
import { queueOutdated } from "@/services/cv-screening-queue";
import { searchPatterns } from "@/services/search";
import type { AdminActor } from "@/types/auth";
import { SUGGESTIONS, type Suggestion } from "@/types/models/scoring";
import type { FilteredView } from "@/types/models/screening";
import type { FilteredCandidateRow, FilteredCounts, FilteredFilters, FilteredList, JobScreeningProgress, ScreeningHealth, ScreeningOverview } from "@/types/screening";

/** An application `a`, its job `j`, its current result `r`, its place in the queue `t` and its job's settings `s`. */
const FROM = `${JOB_APPLICATIONS_TABLE} a
  left join ${JOB_OPENINGS_TABLE} j on j.id = a.job_id
  left join ${CV_SCREENINGS_TABLE} r on r.application_id = a.id and r.latest
  left join ${CV_SCREENING_TASKS_TABLE} t on t.application_id = a.id
  left join ${JOB_SCREENING_TABLE} s on s.job_id = a.job_id`;

/** Not turned down, kept for later, withdrawn, archived, or joined to another application. */
const ACTIVE_SQL = `${listedSql("a")} and a.status not in ('rejected', 'talent_pool', 'withdrawn')`;

/** Everyone with one suggestion who isn't rejected yet. HR's own say puts people on the Accept tab or keeps them off it. */
const suggested = (suggestion: Suggestion): string =>
  suggestion === "accept"
    ? `(${ACTIVE_SQL} and (a.screening_override = 'include' or (a.screening_override is null and (${SUGGESTION_SQL}) = 'accept')))`
    : `(${ACTIVE_SQL} and a.screening_override is distinct from 'include' and (${SUGGESTION_SQL}) = '${suggestion}')`;

/** What puts someone on each tab. It is worked out from their result every time; it isn't a stage they are moved to. */
const VIEW_SQL = {
  ...Object.fromEntries(SUGGESTIONS.map((suggestion) => [suggestion, suggested(suggestion)])),
  all: `(a.joined_to is null and (r.id is not null or t.application_id is not null or a.screening_override is not null))`,
} as Record<FilteredView, string>;

/** One page of a tab, best score first whatever stage they are in, and how many are on each tab under the same filters. */
export async function listFilteredCandidates(actor: AdminActor, filters: FilteredFilters, page: number): Promise<FilteredList> {
  assertCan(actor, "applicants:view");
  const view = filters.view ?? "accept";
  const params: unknown[] = [];
  let where = applicantWhere({ ...filters, skill: undefined }, params);
  const add = (sql: (n: number) => string, value: unknown) => {
    params.push(value);
    where += ` and ${sql(params.length)}`;
  };
  if (filters.years !== undefined) add((n) => `r.experience_years >= $${n}`, filters.years);
  if (filters.skill) add((n) => `exists (select 1 from unnest(r.matched_skills) skill where skill ilike all ($${n}))`, searchPatterns(filters.skill));

  if (filters.disagree) where += ` and ${DISAGREES_SQL}`;

  const [rows, counts] = await Promise.all([
    query<FilteredCandidateRow>(
      `with page as (
         select a.id, x.place, ${DISAGREES_SQL} as disagrees, ${BETTER_JOB_SQL} as better_job
         from (
           select a.id, row_number() over (order by ${BEST_FIRST_SQL}, a.id) as place
           from ${FROM} ${where} and ${VIEW_SQL[view]}
           order by place limit ${ADMIN_PAGE_SIZE} offset ${(page - 1) * ADMIN_PAGE_SIZE}
         ) x
         join ${JOB_APPLICATIONS_TABLE} a on a.id = x.id
         left join ${CV_SCREENINGS_TABLE} r on r.application_id = a.id and r.latest
         left join ${CV_SCREENING_TASKS_TABLE} t on t.application_id = a.id
       )
       select base.*, r.facts_to_check, case when r.result is not null then array(select jsonb_array_elements_text(r.result -> 'missing')) end as missing_skills, r.matched_skills, r.assessments, r.experience_years, r.summary as match_summary, r.needs_review, r.review_reasons,
         r.created_at as analysed_at, t.status as task_status, t.error as task_error,
         page.disagrees, page.better_job
       from (${selectApplication} where a.id in (select id from page)) base
       join page on page.id = base.id
       left join ${CV_SCREENINGS_TABLE} r on r.application_id = base.id and r.latest
       left join ${CV_SCREENING_TASKS_TABLE} t on t.application_id = base.id
       order by page.place`,
      params,
    ),
    queryOne<FilteredCounts>(
      `select ${Object.entries(VIEW_SQL)
        .map(([name, sql]) => `count(*) filter (where ${sql})::int as "${name}"`)
        .join(", ")} from ${FROM} ${where}`,
      params,
    ),
  ]);
  if (!counts) throw new Error("Filtered candidate counts returned no row");
  return { items: rows.map(toFilteredCandidate), counts, total: counts[view], page, pageSize: ADMIN_PAGE_SIZE };
}

/** How far each job's CVs are, for jobs that screen or have screened. Busiest first. */
export async function listScreeningProgress(actor: AdminActor): Promise<JobScreeningProgress[]> {
  assertCan(actor, "applicants:view");
  return query<JobScreeningProgress & Record<string, unknown>>(
    `select j.id as "jobId", j.title, s.enabled,
       count(a.id) filter (where a.screening_allowed)::int as total,
       count(r.id)::int as analysed,
       count(*) filter (where t.status = 'queued')::int as waiting,
       count(*) filter (where t.status = 'checking')::int as running,
       count(*) filter (where ${VIEW_SQL.check})::int as review,
       bool_or(${CURRENT_SCORING_SQL.replace("a.job_id", "j.id")} is not null) as approved,
       count(*) filter (where a.status not in ('selected', 'rejected', 'talent_pool', 'withdrawn') and (t.application_id is null or t.status = 'failed')
         and (t.status = 'failed' or (r.id is not null and ${OUTDATED_SQL})))::int as outdated,
       count(a.id) filter (where not a.screening_allowed)::int as "notAllowed"
     from ${JOB_SCREENING_TABLE} s
     join ${JOB_OPENINGS_TABLE} j on j.id = s.job_id
     left join ${JOB_APPLICATIONS_TABLE} a on a.job_id = j.id
     left join ${CV_SCREENINGS_TABLE} r on r.application_id = a.id and r.latest
     left join ${CV_SCREENING_TASKS_TABLE} t on t.application_id = a.id
     group by j.id, s.enabled
     having s.enabled or count(r.id) > 0 or count(t.application_id) > 0
     order by count(*) filter (where t.status in ('queued', 'checking')) desc, count(a.id) desc, j.title`,
  );
}

/** Screening across every job, for the Hiring overview. */
export async function getScreeningOverview(actor: AdminActor): Promise<ScreeningOverview> {
  assertCan(actor, "applicants:view");
  const row = await queryOne<ScreeningOverview>(
    `select count(*) filter (where ${listedSql("a")})::int as applicants,
       count(*) filter (where t.status = 'queued')::int as waiting,
       count(*) filter (where t.status = 'checking')::int as running,
       count(r.id)::int as analysed,
       count(*) filter (where ${VIEW_SQL.accept})::int as accept,
       count(*) filter (where ${VIEW_SQL.check})::int as check,
       count(*) filter (where a.status = 'shortlisted' and ${listedSql("a")})::int as shortlisted,
       (select count(*)::int from ${INTERVIEWS_TABLE} i where ${COMING_UP_SQL}) as "upcomingInterviews"
     from ${FROM}`,
  );
  if (!row) throw new Error("Screening overview returned no row");
  return row;
}

/** When the background worker last ran, and what stopped it. */
export async function getScreeningHealth(actor: AdminActor): Promise<ScreeningHealth> {
  assertCan(actor, "applicants:view");
  const row = await queryOne<{ last_run_at: Date | null; problem: string | null }>(`select last_run_at, problem from ${CV_SCREENING_WORKER_TABLE} where id`);
  return { lastRunAt: row?.last_run_at ?? null, problem: row?.problem ?? null };
}

/** Has a job's CVs checked again where the setup changed since, or the check failed. Returns how many. */
export async function recheckJob(actor: AdminActor, jobId: string): Promise<number> {
  assertCan(actor, "jobs:edit");
  return transaction(async (client) => {
    const job = await queryOne<{ title: string }>(`select title from ${JOB_OPENINGS_TABLE} where id = $1`, [jobId], client);
    if (!job) throw new NotFoundError();
    const queued = await queueOutdated(client, jobId, actor.userId);
    if (queued) await logActivity(client, actor, { action: "update", entityType: "job_opening", entityId: jobId, summary: `Asked for ${queued} CVs for “${job.title}” to be checked again` });
    return queued;
  });
}

/** Takes a job's waiting CVs out of the queue. Those being checked finish. Returns how many were taken out. */
export async function cancelWaiting(actor: AdminActor, jobId: string): Promise<number> {
  assertCan(actor, "jobs:edit");
  return transaction(async (client) => {
    const rows = await query<{ title: string }>(
      `delete from ${CV_SCREENING_TASKS_TABLE} t using ${JOB_OPENINGS_TABLE} j where j.id = t.job_id and t.job_id = $1 and t.status = 'queued' returning j.title`,
      [jobId],
      client,
    );
    if (rows.length) {
      await logActivity(client, actor, { action: "update", entityType: "job_opening", entityId: jobId, summary: `Cancelled ${rows.length} waiting CV checks for “${rows[0].title}”` });
    }
    return rows.length;
  });
}
