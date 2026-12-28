import "server-only";
import { DEFAULT_RECOMMENDED_SCORE, DEFAULT_SCREENING_WEIGHTS } from "@/config/screening";
import { query, queryOne, transaction } from "@/lib/db";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { JOB_SCREENING_CRITERIA_TABLE, JOB_SCREENING_TABLE } from "@/models/hiring";
import { JOB_APPLICATIONS_TABLE } from "@/models/inbox";
import { CV_SCREENING_TASKS_TABLE, CV_SCREENINGS_TABLE, toCvScreening } from "@/models/screening";
import { USERS_TABLE } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import { queueApplication } from "@/services/cv-screening-queue";
import type { AdminActor } from "@/types/auth";
import type { Queryable } from "@/types/db";
import type { ScreeningOverride } from "@/types/models/screening";
import type { CvMatch, CvMatchRow } from "@/types/screening";

const ENTITY = "job_application";
/** Checks kept on screen per candidate; older ones stay in the database. */
const HISTORY = 10;

/** One candidate's CV match: the current result, earlier ones, where a check is, and HR's own say. */
export async function getCvMatch(actor: AdminActor, applicationId: string): Promise<CvMatch | null> {
  assertCan(actor, "applicants:view");
  const row = await queryOne<CvMatchRow>(
    `select a.job_id, s.enabled, a.screening_allowed, s.recommended_score, s.weight_required, s.weight_experience, s.weight_preferred,
       s.weight_portfolio, s.weight_qualifications, a.screening_override, u.name as override_by_name, a.screening_override_at,
       t.status as task_status, t.error as task_error,
       (select max(c.version) from ${JOB_SCREENING_CRITERIA_TABLE} c where c.job_id = a.job_id) as current_version,
       (select json_agg(x order by x.created_at desc) from (
          select r.id, r.score, r.part_required, r.part_experience, r.part_preferred, r.part_portfolio, r.part_qualifications, r.assessments,
            r.matched_skills, r.experience_years, r.experience_summary, r.summary, r.needs_review, r.review_reasons, r.created_at,
            c.version as criteria_version, c.min_experience_years, ru.name as requested_by_name
          from ${CV_SCREENINGS_TABLE} r
          join ${JOB_SCREENING_CRITERIA_TABLE} c on c.id = r.criteria_id
          left join ${USERS_TABLE} ru on ru.id = r.requested_by
          where r.application_id = a.id order by r.created_at desc limit ${HISTORY}
        ) x) as screenings
     from ${JOB_APPLICATIONS_TABLE} a
     left join ${JOB_SCREENING_TABLE} s on s.job_id = a.job_id
     left join ${CV_SCREENING_TASKS_TABLE} t on t.application_id = a.id
     left join ${USERS_TABLE} u on u.id = a.screening_override_by
     where a.id = $1`,
    [applicationId],
  );
  if (!row) return null;
  const screenings = (row.screenings ?? []).map((item) => toCvScreening({ ...item, created_at: new Date(item.created_at) }));
  const weight = DEFAULT_SCREENING_WEIGHTS;
  return {
    jobId: row.job_id,
    enabled: row.enabled ?? false,
    allowed: row.screening_allowed,
    recommendedScore: row.recommended_score ?? DEFAULT_RECOMMENDED_SCORE,
    weights: {
      required: row.weight_required ?? weight.required,
      experience: row.weight_experience ?? weight.experience,
      preferred: row.weight_preferred ?? weight.preferred,
      portfolio: row.weight_portfolio ?? weight.portfolio,
      qualifications: row.weight_qualifications ?? weight.qualifications,
    },
    override: row.screening_override,
    overrideByName: row.override_by_name,
    overrideAt: row.screening_override_at,
    task: row.task_status ? { status: row.task_status, error: row.task_error } : null,
    screenings,
    outdated: screenings.length > 0 && row.current_version !== null && screenings[0].criteriaVersion < row.current_version,
  };
}

const lockApplicant = async (client: Queryable, id: string) => {
  const row = await queryOne<{ name: string; screening_allowed: boolean; screening_override: ScreeningOverride | null; enabled: boolean | null }>(
    `select a.name, a.screening_allowed, a.screening_override, (select s.enabled from ${JOB_SCREENING_TABLE} s where s.job_id = a.job_id) as enabled
     from ${JOB_APPLICATIONS_TABLE} a where a.id = $1 for update of a`,
    [id],
    client,
  );
  if (!row) throw new NotFoundError();
  return row;
};

/** Puts someone in Recommended, or keeps them out, whatever their score; null goes back to the score. */
export async function setScreeningOverride(actor: AdminActor, id: string, override: ScreeningOverride | null): Promise<void> {
  assertCan(actor, "applicants:edit");
  await transaction(async (client) => {
    const current = await lockApplicant(client, id);
    if (current.screening_override === override) return;
    await query(
      `update ${JOB_APPLICATIONS_TABLE} set screening_override = $2::text,
         screening_override_by = case when $2::text is null then null else $3::uuid end, screening_override_at = case when $2::text is null then null else now() end
       where id = $1`,
      [id, override, actor.userId],
      client,
    );
    await logActivity(client, actor, {
      action: "update",
      entityType: ENTITY,
      entityId: id,
      summary:
        override === "include"
          ? `Added ${current.name} to the recommended candidates`
          : override === "exclude"
            ? `Took ${current.name} out of the recommended candidates`
            : `Let ${current.name}’s CV match decide again`,
      metadata: { from: current.screening_override, to: override },
    });
  });
}

/**
 * Whether someone's CV may be checked automatically. Switching it on means HR has told them. Switching it off takes
 * their CV out of the queue and deletes its results. Returns whether the job screens CVs, so whether a score follows.
 */
export async function setScreeningAllowed(actor: AdminActor, id: string, allowed: boolean): Promise<boolean> {
  assertCan(actor, "applicants:edit");
  return transaction(async (client) => {
    const current = await lockApplicant(client, id);
    const enabled = current.enabled ?? false;
    if (current.screening_allowed === allowed) return enabled;
    await query(`update ${JOB_APPLICATIONS_TABLE} set screening_allowed = $2 where id = $1`, [id, allowed], client);
    if (allowed) {
      await queueApplication(client, id, actor.userId);
    } else {
      await query(`delete from ${CV_SCREENING_TASKS_TABLE} where application_id = $1`, [id], client);
      await query(`delete from ${CV_SCREENINGS_TABLE} where application_id = $1`, [id], client);
    }
    await logActivity(client, actor, {
      action: "update",
      entityType: ENTITY,
      entityId: id,
      summary: allowed ? `Allowed CV screening for ${current.name}, who has been told` : `Stopped CV screening for ${current.name} and deleted its results`,
    });
    return enabled;
  });
}

/** Whether a CV is no longer in the queue: there is a result, or it needs a person. */
export async function isCvChecked(actor: AdminActor, id: string): Promise<boolean> {
  assertCan(actor, "applicants:view");
  const task = await queryOne(`select 1 from ${CV_SCREENING_TASKS_TABLE} where application_id = $1 and status in ('queued', 'checking')`, [id]);
  return task === null;
}

/** Has one CV checked again, against the job's criteria as they are now. The current result stays until the new one is in. */
export async function recheckCv(actor: AdminActor, id: string): Promise<void> {
  assertCan(actor, "applicants:edit");
  await transaction(async (client) => {
    const current = await lockApplicant(client, id);
    if (!current.enabled) throw new ConflictError("CV screening is switched off for this job. Switch it on in the job first.");
    if (!current.screening_allowed) throw new ConflictError(`${current.name} hasn’t been told about the automatic CV check, so their CV isn’t checked.`);
    if (!(await queueApplication(client, id, actor.userId))) throw new ConflictError("This CV is already being checked.");
    await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: id, summary: `Asked for ${current.name}’s CV to be checked again` });
  });
}
