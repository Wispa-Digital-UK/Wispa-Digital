import "server-only";
import { query } from "@/lib/db";
import { JOB_SCREENING_TABLE } from "@/models/hiring";
import { JOB_APPLICATIONS_TABLE } from "@/models/inbox";
import { CV_SCREENING_TASKS_TABLE, CV_SCREENINGS_TABLE, OUTDATED_SQL } from "@/models/screening";
import type { Queryable } from "@/types/db";

/*
 * Putting CVs in line, inside the caller's transaction. An applicant has one place in the queue at most, and only when
 * their job checks CVs and they were told about the check.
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

/** Queues a job's active applicants who have never been checked, e.g. when the check is switched on. */
export async function queueUnscreened(client: Queryable, jobId: string): Promise<number> {
  const rows = await query(
    `insert into ${CV_SCREENING_TASKS_TABLE} (application_id, job_id)
     select a.id, a.job_id ${screenable} and a.job_id = $1 and a.status not in ('selected', 'rejected', 'talent_pool', 'withdrawn')
       and not exists (select 1 from ${CV_SCREENINGS_TABLE} r where r.application_id = a.id and r.latest)
     on conflict (application_id) do nothing
     returning application_id`,
    [jobId],
    client,
  );
  return rows.length;
}

/**
 * Queues a job's active applicants whose result isn't from its current setup, or whose check failed. Without
 * `requestedBy` it happened by itself.
 */
export async function queueOutdated(client: Queryable, jobId: string, requestedBy: string | null = null): Promise<number> {
  const rows = await query(
    `insert into ${CV_SCREENING_TASKS_TABLE} as t (application_id, job_id, requested_by)
     select a.id, a.job_id, $2 ${screenable} and a.job_id = $1 and a.status not in ('selected', 'rejected', 'talent_pool', 'withdrawn')
       and (exists (select 1 from ${CV_SCREENING_TASKS_TABLE} f where f.application_id = a.id and f.status = 'failed')
         or exists (select 1 from ${CV_SCREENINGS_TABLE} r where r.application_id = a.id and r.latest and ${OUTDATED_SQL}))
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

/**
 * Queues every CV of a job for a newly approved setup, whatever stage people are in, so its reports compare like with
 * like. A CV being checked right now starts again: its result would be from the setup before.
 */
export async function queueForScoring(client: Queryable, jobId: string): Promise<number> {
  const rows = await query(
    `insert into ${CV_SCREENING_TASKS_TABLE} (application_id, job_id)
     select a.id, a.job_id ${screenable} and a.job_id = $1
     on conflict (application_id) do update set status = 'queued', attempts = 0, run_after = now(), error = null, requested_by = null, created_at = now()
     returning application_id`,
    [jobId],
    client,
  );
  return rows.length;
}
