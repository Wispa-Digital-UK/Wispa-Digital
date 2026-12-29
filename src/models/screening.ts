import { secondCheckLimits } from "@/config/scoring";
import { missingFrom } from "@/lib/cv-match";
import { JOB_SCORING_TABLE, JOB_SCREENING_CRITERIA_TABLE } from "@/models/hiring";
import { JOB_OPENINGS_TABLE } from "@/models/content";
import { JOB_APPLICATIONS_TABLE, toApplication } from "@/models/inbox";
import { samePersonSql } from "@/models/people";
import type { CvScreening, CvScreeningRow } from "@/types/models/screening";
import type { FilteredCandidate, FilteredCandidateRow } from "@/types/screening";

export const CV_SCREENING_TASKS_TABLE = "cv_screening_tasks";
export const CV_SCREENINGS_TABLE = "cv_screenings";
export const CV_SCREENING_WORKER_TABLE = "cv_screening_worker";
export const CV_FACT_CORRECTIONS_TABLE = "cv_fact_corrections";
export const CV_SKILL_COUNTS_TABLE = "cv_skill_counts";
export const CV_JOB_MATCHES_TABLE = "cv_job_matches";
export const APPLICATION_DECISIONS_TABLE = "application_decisions";

/**
 * How a result `r` was scored before its job had a scoring setup: the parts times the job's weights `s`, out of 100. A
 * part with nothing to judge is left out and the others share its weight.
 */
export const OLD_SCORE_SQL = (() => {
  const parts = ["required", "experience", "preferred", "portfolio", "qualifications"];
  const earned = parts.map((part) => `coalesce(r.part_${part}::numeric * s.weight_${part}, 0)`).join(" + ");
  const possible = parts.map((part) => `case when r.part_${part} is null then 0 else s.weight_${part} end`).join(" + ");
  return `round(100 * (${earned}) / nullif(${possible}, 0))::smallint`;
})();

/** The score of a result `r`, new or old. */
export const TOTAL_SQL = "coalesce(r.total, r.score)::float8";

/**
 * What someone is suggested right now, from their result `r` and their place in the queue `t`. A CV that a person has
 * to read is "check" whatever its score. Null when nothing is suggested: not checked, or scored the old way.
 */
export const SUGGESTION_SQL = "case when t.status in ('review', 'failed') or r.needs_review then 'check' else r.suggestion end";

/** The setup in use for the job of `a`; null before its first approval. */
export const CURRENT_SCORING_SQL = `(select v.id from ${JOB_SCORING_TABLE} v where v.job_id = a.job_id and v.version is not null order by v.version desc limit 1)`;

/** Whether the result `r` of application `a` isn't from what its job uses now. */
export const OUTDATED_SQL = `case when ${CURRENT_SCORING_SQL} is not null then r.scoring_id is distinct from ${CURRENT_SCORING_SQL}
  else (select c.version from ${JOB_SCREENING_CRITERIA_TABLE} c where c.id = r.criteria_id)
    < (select max(v.version) from ${JOB_SCREENING_CRITERIA_TABLE} v where v.job_id = a.job_id) end`;

/** The second check of an application against its own job, out of 100; null before there is one. */
export const secondCheckSql = (alias: string) => `(select m.match from ${CV_JOB_MATCHES_TABLE} m where m.application_id = ${alias}.id and m.job_id = ${alias}.job_id)`;

/** Best score first. Equal scores: the closer second check, then whoever applied first. */
export const BEST_FIRST_SQL = `coalesce(r.total, r.score) desc nulls last, ${secondCheckSql("a")} desc nulls last, a.created_at`;

/** Whether the second check goes against what the score of `r` suggests, by the limits of the setup it was scored with. */
export const DISAGREES_SQL = (() => {
  const limit = (name: keyof typeof secondCheckLimits) => `coalesce((select (v.setup ->> '${name}')::numeric from ${JOB_SCORING_TABLE} v where v.id = r.scoring_id), ${secondCheckLimits[name]})`;
  return `coalesce(r.result ->> 'readable' <> 'false' and case ${SUGGESTION_SQL}
    when 'accept' then ${secondCheckSql("a")} < ${limit("acceptMatch")}
    when 'reject' then ${secondCheckSql("a")} >= ${limit("rejectMatch")} end, false)`;
})();

/**
 * The live job that fits `a` better than their own, as {id, title}: a closer second check, and close enough for that
 * job's own limit. Not one they already have an application for, and nobody who is selected or withdrew.
 */
export const BETTER_JOB_SQL = `(select json_build_object('id', bj.id, 'title', bj.title)
  from ${CV_JOB_MATCHES_TABLE} b join ${JOB_OPENINGS_TABLE} bj on bj.id = b.job_id and bj.status = 'open'
  where b.application_id = a.id and b.job_id is distinct from a.job_id and a.status not in ('selected', 'withdrawn')
    and b.match > coalesce(${secondCheckSql("a")}, 0)
    and b.match >= coalesce((select (v.setup ->> 'acceptMatch')::numeric from ${JOB_SCORING_TABLE} v where v.job_id = b.job_id and v.version is not null order by v.version desc limit 1), ${secondCheckLimits.acceptMatch})
    and not exists (select 1 from ${JOB_APPLICATIONS_TABLE} o where o.job_id = b.job_id and (o.copied_from = a.id or ${samePersonSql("a", "o")}))
  order by b.match desc, bj.created_at limit 1)`;

export const toCvScreening = (row: CvScreeningRow): CvScreening => ({
  id: row.id,
  score: row.score,
  parts: {
    required: row.part_required,
    experience: row.part_experience,
    preferred: row.part_preferred,
    portfolio: row.part_portfolio,
    qualifications: row.part_qualifications,
  },
  assessments: row.assessments,
  matchedSkills: row.matched_skills,
  experienceYears: row.experience_years,
  minExperienceYears: row.min_experience_years,
  experienceSummary: row.experience_summary,
  summary: row.summary,
  needsReview: row.needs_review,
  reviewReasons: row.review_reasons,
  criteriaVersion: row.criteria_version,
  requestedByName: row.requested_by_name,
  createdAt: new Date(row.created_at),
  scored:
    row.result && row.setup && row.suggestion && row.total !== null
      ? { total: row.total, high: row.total_high ?? row.total, suggestion: row.suggestion, result: row.result, setup: row.setup, version: row.scoring_version ?? 0 }
      : null,
});

export const toFilteredCandidate = (row: FilteredCandidateRow): FilteredCandidate => ({
  ...toApplication(row),
  matchedSkills: row.matched_skills ?? [],
  missing: row.missing_skills ?? missingFrom(row.assessments ?? []),
  experienceYears: row.experience_years,
  matchSummary: row.match_summary,
  reviewReasons: row.review_reasons ?? [],
  analysedAt: row.analysed_at,
  factsToCheck: row.facts_to_check ?? 0,
  task: row.task_status ? { status: row.task_status, error: row.task_error } : null,
  override: row.screening_override,
  disagrees: row.disagrees,
  betterJob: row.better_job,
});
