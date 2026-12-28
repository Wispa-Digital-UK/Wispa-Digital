import "server-only";
import { query, queryOne } from "@/lib/db";
import { assertCan } from "@/lib/permissions";
import { blankScreening, sameCriteria, sameScreening } from "@/lib/screening";
import { JOB_SCREENING_CRITERIA_TABLE, JOB_SCREENING_TABLE, toJobScreening } from "@/models/hiring";
import { logActivity } from "@/services/activity-log";
import { countChecking, queueOutdated, queueUnscreened, rescoreJob } from "@/services/cv-screening-queue";
import type { AdminActor } from "@/types/auth";
import type { Queryable } from "@/types/db";
import type { JobScreening, JobScreeningRow } from "@/types/models/hiring";
import type { CvsQueued } from "@/types/screening";

async function readScreening(jobId: string, client?: Queryable): Promise<JobScreening | null> {
  const row = await queryOne<JobScreeningRow>(
    `select s.enabled, s.weight_required, s.weight_experience, s.weight_preferred, s.weight_portfolio, s.weight_qualifications,
       s.recommended_score, c.version, c.required_skills, c.preferred_skills, c.min_experience_years, c.certifications,
       c.qualifications, c.portfolio
     from ${JOB_SCREENING_TABLE} s
     join lateral (
       select * from ${JOB_SCREENING_CRITERIA_TABLE} v where v.job_id = s.job_id order by v.version desc limit 1
     ) c on true
     where s.job_id = $1`,
    [jobId],
    client,
  );
  return row ? toJobScreening(row) : null;
}

/** A job's screening settings with its current criteria, or the suggested starting point when none are saved. */
export async function getJobScreening(actor: AdminActor, jobId: string): Promise<JobScreening> {
  assertCan(actor, "jobs:view");
  return (await readScreening(jobId)) ?? blankScreening();
}

/**
 * Saves a job's screening settings inside the transaction that saves the job, which holds the job's row. Changed
 * criteria become the next version and earlier ones are kept; changed weights or score don't need a new version.
 * Scores follow new weights at once. While screening is on, applicants nobody has checked yet are queued, and after a
 * change to the criteria so are those checked against the old ones. Says whether CVs are being checked because of it.
 */
export async function saveJobScreening(client: Queryable, actor: AdminActor, job: { id: string; title: string }, next: Omit<JobScreening, "version">): Promise<CvsQueued> {
  const saved = await readScreening(job.id, client);
  const current = saved ?? blankScreening();
  const wanted: JobScreening = { ...next, version: current.version };
  if (sameScreening(current, wanted)) return null;

  const { weights, criteria } = wanted;
  const newCriteria = !saved || !sameCriteria(current.criteria, criteria);
  if (newCriteria) {
    await query(
      `insert into ${JOB_SCREENING_CRITERIA_TABLE}
         (job_id, version, required_skills, preferred_skills, min_experience_years, certifications, qualifications, portfolio, created_by)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        job.id,
        current.version + 1,
        criteria.requiredSkills,
        criteria.preferredSkills,
        criteria.minExperienceYears,
        criteria.certifications,
        criteria.qualifications,
        criteria.portfolio,
        actor.userId,
      ],
      client,
    );
  }
  await query(
    `insert into ${JOB_SCREENING_TABLE}
       (job_id, enabled, weight_required, weight_experience, weight_preferred, weight_portfolio, weight_qualifications, recommended_score, updated_by)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     on conflict (job_id) do update set
       enabled = excluded.enabled, weight_required = excluded.weight_required, weight_experience = excluded.weight_experience,
       weight_preferred = excluded.weight_preferred, weight_portfolio = excluded.weight_portfolio,
       weight_qualifications = excluded.weight_qualifications, recommended_score = excluded.recommended_score, updated_by = excluded.updated_by`,
    [
      job.id,
      wanted.enabled,
      weights.required,
      weights.experience,
      weights.preferred,
      weights.portfolio,
      weights.qualifications,
      wanted.recommendedScore,
      actor.userId,
    ],
    client,
  );
  await rescoreJob(client, job.id);
  let queued: CvsQueued = null;
  if (wanted.enabled) {
    const first = await queueUnscreened(client, job.id);
    const again = newCriteria ? await queueOutdated(client, job.id) : 0;
    // CVs still in the queue from before are compared with the new criteria too.
    if (again || (newCriteria && saved?.enabled && (await countChecking(client, job.id)))) queued = "again";
    else if (first) queued = "first";
  }
  await logActivity(client, actor, {
    action: "update",
    entityType: "job_opening",
    entityId: job.id,
    summary:
      current.enabled === wanted.enabled
        ? `Changed CV screening for “${job.title}”`
        : `Switched CV screening ${wanted.enabled ? "on" : "off"} for “${job.title}”`,
    metadata: { enabled: wanted.enabled, criteriaVersion: newCriteria ? current.version + 1 : current.version, recommendedScore: wanted.recommendedScore, weights },
  });
  return queued;
}

/** Gives a duplicated job the same screening settings, starting its criteria again at version 1. */
export async function copyJobScreening(client: Queryable, actor: AdminActor, fromId: string, toId: string): Promise<void> {
  await query(
    `insert into ${JOB_SCREENING_CRITERIA_TABLE}
       (job_id, version, required_skills, preferred_skills, min_experience_years, certifications, qualifications, portfolio, created_by)
     select $2, 1, required_skills, preferred_skills, min_experience_years, certifications, qualifications, portfolio, $3
     from ${JOB_SCREENING_CRITERIA_TABLE} where job_id = $1 order by version desc limit 1`,
    [fromId, toId, actor.userId],
    client,
  );
  await query(
    `insert into ${JOB_SCREENING_TABLE}
       (job_id, enabled, weight_required, weight_experience, weight_preferred, weight_portfolio, weight_qualifications, recommended_score, updated_by)
     select $2, enabled, weight_required, weight_experience, weight_preferred, weight_portfolio, weight_qualifications, recommended_score, $3
     from ${JOB_SCREENING_TABLE} where job_id = $1`,
    [fromId, toId, actor.userId],
    client,
  );
}
