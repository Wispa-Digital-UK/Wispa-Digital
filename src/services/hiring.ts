import "server-only";
import { APPLICATION_WAITING_DAYS, DEADLINE_SOON_DAYS, OVERVIEW_LIST_SIZE, QUIET_JOB_DAYS } from "@/config/hiring";
import { query, queryOne } from "@/lib/db";
import { assertCan } from "@/lib/permissions";
import { JOB_COLUMNS, JOB_FROM, JOB_OPENINGS_TABLE, toJobOpening } from "@/models/content";
import { DEPARTMENTS_TABLE } from "@/models/hiring";
import { JOB_APPLICATIONS_TABLE } from "@/models/inbox";
import type { AdminActor } from "@/types/auth";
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
       )::int as quiet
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
       count(*) filter (where status = 'interviewing')::int as interviewing,
       count(*) filter (where status = 'selected')::int as selected,
       count(*) filter (where status = 'rejected')::int as rejected,
       count(*) filter (where status = 'new' and created_at < now() - make_interval(days => $1::int))::int as waiting,
       count(*) filter (where created_at >= now() - interval '7 days')::int as "thisWeek",
       count(*) filter (where created_at >= now() - interval '14 days' and created_at < now() - interval '7 days')::int as "lastWeek"
     from ${JOB_APPLICATIONS_TABLE}`,
    [APPLICATION_WAITING_DAYS],
  );
  if (!row) throw new Error("Applicant overview returned no row");
  return row;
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
     left join ${JOB_APPLICATIONS_TABLE} a on a.job_id = j.id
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
