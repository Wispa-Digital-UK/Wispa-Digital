import "server-only";
import { query, queryOne, transaction } from "@/lib/db";
import { ConflictError, NotFoundError, PermissionError } from "@/lib/errors";
import { hiringPaths, jobEditHref } from "@/lib/hiring-links";
import { assertCan, can } from "@/lib/permissions";
import { JOB_OPENINGS_TABLE } from "@/models/content";
import { USERS_TABLE } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import { getHiringSettings } from "@/services/hiring-settings";
import { notify } from "@/services/notifications";
import type { AdminActor } from "@/types/auth";
import type { Queryable } from "@/types/db";
import type { JobToApprove, JobTeam, JobTeamRow } from "@/types/offers";

const ENTITY = "job_opening";

const TEAM_SQL = `select j.id, j.title, j.status, j.summary, j.positions_count, j.recruiter_id, j.hiring_manager_id, m.name as manager_name, j.approval_asked_at, j.approved_at, a.name as approved_by_name
  from ${JOB_OPENINGS_TABLE} j left join ${USERS_TABLE} m on m.id = j.hiring_manager_id left join ${USERS_TABLE} a on a.id = j.approved_by`;

const mayApprove = (actor: AdminActor, managerId: string | null): boolean => actor.role === "admin" || (managerId !== null && managerId === actor.userId);

/** Who is behind a job, and where its approval is. */
export async function getJobTeam(actor: AdminActor, jobId: string): Promise<JobTeam> {
  assertCan(actor, "jobs:view");
  const row = await queryOne<JobTeamRow>(`${TEAM_SQL} where j.id = $1`, [jobId]);
  if (!row) throw new NotFoundError();
  return {
    recruiterId: row.recruiter_id,
    hiringManagerId: row.hiring_manager_id,
    managerName: row.manager_name,
    askedAt: row.approval_asked_at,
    approvedAt: row.approved_at,
    approvedByName: row.approved_by_name,
    canApprove: mayApprove(actor, row.hiring_manager_id),
  };
}

/** The drafts waiting for a yes: all of them for an admin or anyone who sees jobs, otherwise those they are the hiring manager of. */
export async function listJobsToApprove(actor: AdminActor): Promise<JobToApprove[]> {
  const rows = await query<JobTeamRow>(
    `${TEAM_SQL} where j.status = 'draft' and j.approval_asked_at is not null and j.approved_at is null and ($1 or j.hiring_manager_id = $2) order by j.approval_asked_at`,
    [can(actor, "jobs:view"), actor.userId],
  );
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    summary: row.summary,
    positions: row.positions_count,
    managerName: row.manager_name,
    askedAt: row.approval_asked_at as Date,
    canApprove: mayApprove(actor, row.hiring_manager_id),
  }));
}

/** Refuses to publish a draft without a yes, while the approval is switched on. `changed`: this save changes what was approved. */
export async function assertApproved(client: Queryable, jobId: string, changed: boolean): Promise<void> {
  if (!(await getHiringSettings(client)).jobApproval) return;
  const row = await queryOne<{ approved_at: Date | null }>(`select approved_at from ${JOB_OPENINGS_TABLE} where id = $1`, [jobId], client);
  if (row?.approved_at && !changed) return;
  throw new ConflictError(row?.approved_at ? "These changes need a new approval. Save them as a draft, then ask again." : "The hiring manager hasn’t approved this job yet, so it can’t be published.");
}

/** Asks a draft's hiring manager to look at it. */
export async function askJobApproval(actor: AdminActor, jobId: string): Promise<string> {
  assertCan(actor, "jobs:edit");
  return transaction(async (client) => {
    const job = await queryOne<JobTeamRow>(`${TEAM_SQL} where j.id = $1 for update of j`, [jobId], client);
    if (!job) throw new NotFoundError();
    if (job.status !== "draft") throw new ConflictError("Only a draft needs approval.");
    if (!job.hiring_manager_id || !job.manager_name) throw new ConflictError("Pick a hiring manager for this job and save it first.");
    if (job.approved_at) throw new ConflictError("This job is approved already.");
    await query(`update ${JOB_OPENINGS_TABLE} set approval_asked_at = now() where id = $1`, [jobId], client);
    await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: jobId, summary: `Asked ${job.manager_name} to approve job opening “${job.title}”` });
    await notify(client, { userIds: [job.hiring_manager_id], except: actor.userId }, { type: "system", title: `Approve the job “${job.title}”`, message: `Asked by ${actor.name}`, link: hiringPaths.offers });
    return job.manager_name;
  });
}

/** A yes from the job's hiring manager, or an admin. It doesn't publish the job. */
export async function approveJob(actor: AdminActor, jobId: string): Promise<void> {
  await transaction(async (client) => {
    const job = await queryOne<JobTeamRow>(`${TEAM_SQL} where j.id = $1 for update of j`, [jobId], client);
    if (!job) throw new NotFoundError();
    if (!mayApprove(actor, job.hiring_manager_id)) throw new PermissionError();
    if (job.status !== "draft" || job.approved_at || !job.approval_asked_at) throw new ConflictError("This job isn’t waiting for approval any more. Reload the page.");
    await query(`update ${JOB_OPENINGS_TABLE} set approved_at = now(), approved_by = $2 where id = $1`, [jobId, actor.userId], client);
    await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: jobId, summary: `Approved job opening “${job.title}”` });
    if (job.recruiter_id) {
      await notify(client, { userIds: [job.recruiter_id], except: actor.userId }, { type: "system", title: `“${job.title}” is approved`, message: "You can publish it now", link: jobEditHref(jobId) });
    }
  });
}
