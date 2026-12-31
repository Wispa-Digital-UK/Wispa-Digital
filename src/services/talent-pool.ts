import "server-only";
import { assertNotArchived } from "@/lib/archive";
import { formatDate, todayIn } from "@/lib/dates";
import { query, queryOne, transaction } from "@/lib/db";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { archivedSql } from "@/models/archive";
import { JOB_OPENINGS_TABLE } from "@/models/content";
import { JOB_APPLICATIONS_TABLE } from "@/models/inbox";
import { samePersonSql } from "@/models/people";
import { logActivity } from "@/services/activity-log";
import { queueApplication } from "@/services/cv-screening-queue";
import type { AdminActor } from "@/types/auth";
import type { SelectOption } from "@/types/common";
import type { Queryable } from "@/types/db";
import type { ApplicationStatus } from "@/types/models/inbox";

const ENTITY = "job_application";

/** The open and paused jobs someone in the Talent Pool can be put forward for, other than the one they applied for. */
export async function listJobsFor(actor: AdminActor, applicationId: string): Promise<SelectOption[]> {
  assertCan(actor, "applicants:view");
  return query<SelectOption & Record<string, unknown>>(
    `select j.id as value, j.title as label from ${JOB_OPENINGS_TABLE} j
     where j.status in ('open', 'paused') and j.id is distinct from (select a.job_id from ${JOB_APPLICATIONS_TABLE} a where a.id = $1) order by j.title`,
    [applicationId],
  );
}

/** Until when someone in the Talent Pool agreed that we keep their details; null when they haven't said. */
export async function setKeepUntil(actor: AdminActor, id: string, day: string | null): Promise<void> {
  assertCan(actor, "applicants:decide");
  await transaction(async (client) => {
    const row = await queryOne<{ name: string }>(`update ${JOB_APPLICATIONS_TABLE} set keep_until = $2 where id = $1 and status = 'talent_pool' returning name`, [id, day], client);
    if (!row) throw new ConflictError("They aren’t in the Talent Pool any more. Reload the page.");
    await logActivity(client, actor, {
      action: "update",
      entityType: ENTITY,
      entityId: id,
      summary: day ? `${row.name} agreed that we keep their details until ${formatDate(day, "UTC")}` : `Cleared how long we may keep ${row.name}’s details`,
    });
  });
}

type Applicant = { name: string; archived: boolean; status: ApplicationStatus; keep_until: string | null; job_id: string | null };

async function lockApplicant(client: Queryable, id: string): Promise<Applicant> {
  const row = await queryOne<Applicant>(`select a.name, a.status, ${archivedSql("a")} as archived, a.keep_until::text as keep_until, a.job_id from ${JOB_APPLICATIONS_TABLE} a where a.id = $1 for update`, [id], client);
  if (!row) throw new NotFoundError();
  assertNotArchived(row);
  return row;
}

/** Makes someone's application for another job: the same details and CV, starting at New. The old one isn't changed. Returns the new one's id. */
async function copyTo(client: Queryable, actor: AdminActor, id: string, old: Applicant, jobId: string, how: string): Promise<string> {
  const job = await queryOne<{ title: string; status: string }>(`select title, status from ${JOB_OPENINGS_TABLE} where id = $1`, [jobId], client);
  if (!job || (job.status !== "open" && job.status !== "paused")) throw new ConflictError("That job isn’t open any more. Pick another.", "jobId");
  if (old.job_id === jobId) throw new ConflictError("They already applied for this job. Move them to Shortlisted instead.", "jobId");
  const there = await queryOne(
    `select 1 from ${JOB_APPLICATIONS_TABLE} a join ${JOB_APPLICATIONS_TABLE} b on b.job_id = $2 and (b.copied_from = a.id or ${samePersonSql("a", "b")}) where a.id = $1 limit 1`,
    [id, jobId],
    client,
  );
  if (there) throw new ConflictError(`${old.name} already has an application for ${job.title}.`, "jobId");
  const row = await queryOne<{ id: string }>(
    `insert into ${JOB_APPLICATIONS_TABLE}
       (job_id, job_title, name, email, phone, portfolio_url, cv_path, cv_filename, cv_hash, source, location, linkedin_url, github_url, screening_allowed, copied_from)
     select $2, $3, name, email, phone, portfolio_url, cv_path, cv_filename, cv_hash, source, location, linkedin_url, github_url, screening_allowed, id
     from ${JOB_APPLICATIONS_TABLE} where id = $1 returning id`,
    [id, jobId, job.title],
    client,
  );
  if (!row) throw new Error("Insert returned no row");
  await queueApplication(client, row.id, actor.userId);
  for (const entityId of [id, row.id]) {
    await logActivity(client, actor, { action: "create", entityType: ENTITY, entityId, summary: `Put ${old.name} forward for ${job.title} ${how}`, metadata: { from: id, to: row.id } });
  }
  return row.id;
}

/** Puts someone from the Talent Pool forward for another job. Only while their permission lasts. */
export async function applyAgain(actor: AdminActor, id: string, jobId: string): Promise<string> {
  assertCan(actor, "applicants:decide");
  return transaction(async (client) => {
    const old = await lockApplicant(client, id);
    if (old.status !== "talent_pool") throw new ConflictError(`${old.name} isn’t in the Talent Pool any more. Reload the page.`);
    if (!old.keep_until) throw new ConflictError(`Ask ${old.name} if we may keep their details, and save until when. Then you can put them forward.`, "jobId");
    if (old.keep_until < todayIn()) throw new ConflictError(`${old.name}’s permission ended on ${formatDate(old.keep_until, "UTC")}. Ask them again first.`, "jobId");
    return copyTo(client, actor, id, old, jobId, "from the Talent Pool");
  });
}

/** Puts someone forward for a job they may fit better than the one they applied for. A person's click, never the check's. */
export async function suggestForJob(actor: AdminActor, id: string, jobId: string): Promise<string> {
  assertCan(actor, "applicants:decide");
  return transaction(async (client) => {
    const old = await lockApplicant(client, id);
    if (old.status === "talent_pool") throw new ConflictError(`${old.name} is in the Talent Pool. Use “Put forward for another job” there, once they have agreed.`);
    if (old.status === "selected" || old.status === "withdrawn") throw new ConflictError(`${old.name} is ${old.status === "selected" ? "selected for this job" : "no longer interested"}. Reload the page.`);
    return copyTo(client, actor, id, old, jobId, "because they may fit it better");
  });
}
