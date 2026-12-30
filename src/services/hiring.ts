import "server-only";
import { DEADLINE_SOON_DAYS, OVERVIEW_LIST_SIZE, QUIET_JOB_DAYS } from "@/config/hiring";
import { query, queryOne } from "@/lib/db";
import { assertCan } from "@/lib/permissions";
import { archivedSql, listedSql } from "@/models/archive";
import { JOB_COLUMNS, JOB_FROM, JOB_OPENINGS_TABLE, toJobOpening } from "@/models/content";
import { COMING_UP_SQL } from "@/lib/interviews";
import { DEPARTMENTS_TABLE, INTERVIEWS_TABLE, OFFERS_TABLE } from "@/models/hiring";
import { JOB_APPLICATIONS_TABLE } from "@/models/inbox";
import { CV_SCREENING_TASKS_TABLE, CV_SCREENINGS_TABLE, DISAGREES_SQL, SUGGESTION_SQL } from "@/models/screening";
import { LATE_SQL, OFFER_ENDING_SQL } from "@/models/waiting";
import type { AdminActor } from "@/types/auth";
import type { JobNumbers } from "@/types/hiring";
import { SUGGESTIONS, type Suggestion } from "@/types/models/scoring";
import type { JobOpening, JobOpeningRow } from "@/types/models/content";
import type { ApplicantOverview, DepartmentColor, DepartmentHiring, JobOverview } from "@/types/models/hiring";

/** How many jobs are in each status, and the open ones that need a look: closing soon, past their deadline, or quiet. */
export async function getJobOverview(actor: AdminActor): Promise<JobOverview> {
  assertCan(actor, "jobs:view");
  const row = await queryOne<JobOverview>(
    `select
       count(*) filter (where status = 'open')::int as open,
       count(*) filter (where status = 'draft')::int as draft,
       count(*) filter (where status = 'paused')::int as paused,
       count(*) filter (where status = 'closed')::int as closed,
       coalesce(sum(positions_count) filter (where status = 'open'), 0)::int as "openPositions",
       count(*) filter (where status = 'open' and closes_at between current_date and current_date + $1::int)::int as "closingSoon",
       count(*) filter (where status = 'open' and closes_at < current_date)::int as "deadlinePassed",
       count(*) filter (
         where status = 'open' and published_at < now() - make_interval(days => $2::int)
           and not exists (select 1 from ${JOB_APPLICATIONS_TABLE} a where a.job_id = j.id)
       )::int as quiet,
       count(*) filter (where status = 'open' and positions_count <= (select count(*) from ${JOB_APPLICATIONS_TABLE} a where a.job_id = j.id and a.hiring_progress = 'hired'))::int as filled,
       count(*) filter (where status = 'draft' and approval_asked_at is not null and approved_at is null)::int as "toApprove"
     from ${JOB_OPENINGS_TABLE} j`,
    [DEADLINE_SOON_DAYS, QUIET_JOB_DAYS],
  );
  if (!row) throw new Error("Job overview returned no row");
  return row;
}

/** Applicants per stage, how many new ones have waited too long, and this week's applications against last week's. */
export async function getApplicantOverview(actor: AdminActor): Promise<ApplicantOverview> {
  assertCan(actor, "applicants:view");
  const row = await queryOne<ApplicantOverview>(
    `select
       count(*)::int as total,
       count(*) filter (where status = 'new')::int as new,
       count(*) filter (where status = 'shortlisted')::int as shortlisted,
       count(*) filter (where status = 'waitlist')::int as waitlist,
       count(*) filter (where status = 'interviewing')::int as interviewing,
       count(*) filter (where status = 'selected')::int as selected,
       count(*) filter (where status = 'rejected')::int as rejected,
       count(*) filter (where status = 'talent_pool')::int as talent_pool,
       count(*) filter (where status = 'withdrawn')::int as withdrawn,
       count(*) filter (where late)::int as late,
       (select count(*)::int from ${OFFERS_TABLE} o where ${OFFER_ENDING_SQL}) as "offersEnding",
       count(*) filter (where status = 'new' and scored)::int as ready,
       count(*) filter (where status = 'new' and not scored and not queued)::int as unread,
       count(*) filter (where status = 'shortlisted' and not booked)::int as "toBook",
       count(*) filter (where status = 'new' and late)::int as waiting,
       count(*) filter (where created_at >= now() - interval '7 days')::int as "thisWeek",
       count(*) filter (where created_at >= now() - interval '14 days' and created_at < now() - interval '7 days')::int as "lastWeek"
     from (
       select a.status, a.created_at,
         exists (select 1 from ${CV_SCREENINGS_TABLE} r where r.application_id = a.id and r.latest) as scored,
         exists (select 1 from ${CV_SCREENING_TASKS_TABLE} t where t.application_id = a.id and t.status in ('queued', 'checking')) as queued,
         exists (select 1 from ${INTERVIEWS_TABLE} i where i.application_id = a.id and ${COMING_UP_SQL}) as booked,
         ${LATE_SQL} as late
       from ${JOB_APPLICATIONS_TABLE} a where ${listedSql("a")}
     ) a`,
  );
  if (!row) throw new Error("Applicant overview returned no row");
  return row;
}

/** One job's numbers; without a job, those of the open job with the most applicants. Null while there are no jobs. */
export async function getJobNumbers(actor: AdminActor, jobId: string | null): Promise<JobNumbers | null> {
  assertCan(actor, "applicants:view");
  const scored = (suggestion: Suggestion) => `count(*) filter (where total is not null and suggestion = '${suggestion}')::int as ${suggestion}`;
  return queryOne<JobNumbers>(
    `with job as (
       select j.id, j.positions_count from ${JOB_OPENINGS_TABLE} j where $1::uuid is null or j.id = $1
       order by j.status = 'open' desc, (select count(*) from ${JOB_APPLICATIONS_TABLE} a where a.job_id = j.id) desc limit 1
     ), people as (
       select a.status, a.hiring_progress, ${archivedSql("a")} as archived, r.total, ${SUGGESTION_SQL} as suggestion, ${DISAGREES_SQL} as disagrees
       from job join ${JOB_APPLICATIONS_TABLE} a on a.job_id = job.id and a.joined_to is null
       left join ${CV_SCREENINGS_TABLE} r on r.application_id = a.id and r.latest
       left join ${CV_SCREENING_TASKS_TABLE} t on t.application_id = a.id
     )
     select (select id from job) as "jobId",
       (select count(*)::int from ${JOB_APPLICATIONS_TABLE} a where a.job_id = (select id from job) and a.cv_path is not null) as files,
       count(*)::int as people, ${SUGGESTIONS.map(scored).join(", ")},
       count(*) filter (where disagrees)::int as disagree, count(*) filter (where total is null)::int as unscored, round(avg(total), 1)::float8 as average,
       count(*) filter (where status = 'new' and not archived)::int as waiting,
       count(*) filter (where status = 'interviewing' and not archived)::int as interviewing,
       count(*) filter (where hiring_progress in ('offer_pending', 'offer_sent', 'offer_accepted') and not archived)::int as "atOffer",
       count(*) filter (where hiring_progress = 'hired')::int as hired,
       greatest((select positions_count from job) - count(*) filter (where hiring_progress = 'hired'), 0)::int as left
     from people having (select id from job) is not null`,
    [jobId],
  );
}

/** Each department that has jobs: its open jobs and where its applicants are, busiest first. */
export async function getDepartmentHiring(actor: AdminActor): Promise<DepartmentHiring[]> {
  assertCan(actor, "jobs:view");
  assertCan(actor, "applicants:view");
  const rows = await query<Omit<DepartmentHiring, "color"> & { color: string }>(
    `select d.id, d.name, d.color,
       count(distinct j.id) filter (where j.status = 'open')::int as "openJobs",
       count(a.id)::int as applicants,
       count(a.id) filter (where a.status = 'new')::int as "newApplicants",
       count(a.id) filter (where a.status = 'interviewing')::int as interviewing,
       count(a.id) filter (where a.status = 'selected')::int as selected
     from ${DEPARTMENTS_TABLE} d
     join ${JOB_OPENINGS_TABLE} j on j.department_id = d.id
     left join ${JOB_APPLICATIONS_TABLE} a on a.job_id = j.id and ${listedSql("a")}
     group by d.id
     order by count(a.id) desc, count(distinct j.id) filter (where j.status = 'open') desc, lower(d.name)`,
  );
  return rows.map((row) => ({ ...row, color: row.color as DepartmentColor }));
}

/** Open jobs whose deadline is today or later, soonest first. */
export async function listUpcomingDeadlines(actor: AdminActor): Promise<JobOpening[]> {
  assertCan(actor, "jobs:view");
  const rows = await query<JobOpeningRow>(
    `select ${JOB_COLUMNS} from ${JOB_FROM}
     where j.status = 'open' and j.closes_at >= current_date
     order by j.closes_at, j.title limit $1`,
    [OVERVIEW_LIST_SIZE],
  );
  return rows.map(toJobOpening);
}
