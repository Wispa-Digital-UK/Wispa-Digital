import { missingFrom } from "@/lib/cv-match";
import { toApplication } from "@/models/inbox";
import type { CvScreening, CvScreeningRow } from "@/types/models/screening";
import type { FilteredCandidate, FilteredCandidateRow } from "@/types/screening";

export const CV_SCREENING_TASKS_TABLE = "cv_screening_tasks";
export const CV_SCREENINGS_TABLE = "cv_screenings";
export const CV_SCREENING_WORKER_TABLE = "cv_screening_worker";

/**
 * The score of a result `r` under its job's weights `s`: the parts times their weights, out of 100. A part with
 * nothing to judge is left out and the others share its weight. The one place the formula is written.
 */
export const SCORE_SQL = (() => {
  const parts = ["required", "experience", "preferred", "portfolio", "qualifications"];
  const earned = parts.map((part) => `coalesce(r.part_${part}::numeric * s.weight_${part}, 0)`).join(" + ");
  const possible = parts.map((part) => `case when r.part_${part} is null then 0 else s.weight_${part} end`).join(" + ");
  return `round(100 * (${earned}) / nullif(${possible}, 0))::smallint`;
})();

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
});

export const toFilteredCandidate = (row: FilteredCandidateRow): FilteredCandidate => ({
  ...toApplication(row),
  score: row.score,
  matchedSkills: row.matched_skills ?? [],
  missing: missingFrom(row.assessments ?? []),
  experienceYears: row.experience_years,
  matchSummary: row.match_summary,
  reviewReasons: row.review_reasons ?? [],
  analysedAt: row.analysed_at,
  task: row.task_status ? { status: row.task_status, error: row.task_error } : null,
  override: row.screening_override,
});
