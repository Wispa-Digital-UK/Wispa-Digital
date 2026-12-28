import "server-only";
import { query } from "@/lib/db";
import { JOB_SCREENING_CRITERIA_TABLE, JOB_SCREENING_TABLE } from "@/models/hiring";
import { JOB_APPLICATIONS_TABLE } from "@/models/inbox";
import { CV_SCREENING_TASKS_TABLE, CV_SCREENINGS_TABLE, SCORE_SQL } from "@/models/screening";
import type { CountRow, Queryable } from "@/types/db";

/*
 * Putting CVs in line, inside the caller's transaction. An applicant has one place in the queue at most, and only when
 * their job screens CVs and they were told about the check.
 */

const screenable = `from ${JOB_APPLICATIONS_TABLE} a join ${JOB_SCREENING_TABLE} s on s.job_id = a.job_id and s.enabled
   where a.screening_allowed`;

/** Queues one applicant again from the start, unless their CV is already on its way. Returns whether it was queued. */
export async function queueApplication(client: Queryable, applicationId: string, requestedBy: string | null = null): Promise<boolean> {
  const rows = await query(
    `insert into ${CV_SCREENING_TASKS_TABLE} as t (application_id, job_id, requested_by)
     select a.id, a.job_id, $2 ${screenable} and a.id = $1
     on conflict (application_id) do update set
       job_id = excluded.job_id, status = 'queued', attempts = 0, run_after = now(), error = null,
       requested_by = excluded.requested_by, created_at = now()
     where t.status in ('review', 'failed')
     returning t.application_id`,
    [applicationId, requestedBy],
    client,
  );
  return rows.length > 0;
}

/** Queues a job's active applicants who have never been checked, e.g. when screening is switched on. */
export async function queueUnscreened(client: Queryable, jobId: string): Promise<number> {
  const rows = await query(
    `insert into ${CV_SCREENING_TASKS_TABLE} (application_id, job_id)
     select a.id, a.job_id ${screenable} and a.job_id = $1 and a.status not in ('selected', 'rejected')
       and not exists (select 1 from ${CV_SCREENINGS_TABLE} r where r.application_id = a.id and r.latest)
     on conflict (application_id) do nothing
     returning application_id`,
    [jobId],
    client,
  );
  return rows.length;
}

/**
 * Queues a job's active applicants whose result is from older criteria, or whose check failed. Without `requestedBy`
 * it happened by itself, because the job changed.
 */
export async function queueOutdated(client: Queryable, jobId: string, requestedBy: string | null = null): Promise<number> {
  const rows = await query(
    `insert into ${CV_SCREENING_TASKS_TABLE} as t (application_id, job_id, requested_by)
     select a.id, a.job_id, $2 ${screenable} and a.job_id = $1 and a.status not in ('selected', 'rejected')
       and (exists (select 1 from ${CV_SCREENING_TASKS_TABLE} f where f.application_id = a.id and f.status = 'failed')
         or exists (select 1 from ${CV_SCREENINGS_TABLE} r join ${JOB_SCREENING_CRITERIA_TABLE} c on c.id = r.criteria_id
              where r.application_id = a.id and r.latest
                and c.version < (select max(v.version) from ${JOB_SCREENING_CRITERIA_TABLE} v where v.job_id = a.job_id)))
     on conflict (application_id) do update set
       status = 'queued', attempts = 0, run_after = now(), error = null,
       requested_by = excluded.requested_by, created_at = now()
     where t.status = 'failed'
     returning t.application_id`,
    [jobId, requestedBy],
    client,
  );
  return rows.length;
}

/** How many of a job's CVs are on their way to a result. */
export async function countChecking(client: Queryable, jobId: string): Promise<number> {
  const [row] = await query<CountRow>(`select count(*)::int as total from ${CV_SCREENING_TASKS_TABLE} where job_id = $1 and status in ('queued', 'checking')`, [jobId], client);
  return row?.total ?? 0;
}

/** Works out a job's scores again after its weights changed. The CVs aren't read again: what they show hasn't changed. */
export async function rescoreJob(client: Queryable, jobId: string): Promise<void> {
  await query(
    `update ${CV_SCREENINGS_TABLE} r set score = ${SCORE_SQL} from ${JOB_SCREENING_TABLE} s where s.job_id = r.job_id and r.job_id = $1 and r.latest`,
    [jobId],
    client,
  );
}
