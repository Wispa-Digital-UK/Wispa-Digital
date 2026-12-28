import type { ScreeningPart } from "@/types/models/hiring";

export const SCREENING_TASK_STATUSES = ["queued", "checking", "review", "failed"] as const;

/** Where a CV is on its way to a result. Review: it can't be read. Failed: the check kept going wrong. */
export type ScreeningTaskStatus = (typeof SCREENING_TASK_STATUSES)[number];

export const SCREENING_OVERRIDES = ["include", "exclude"] as const;

/** HR's own say: always recommended, or never, whatever the score. */
export type ScreeningOverride = (typeof SCREENING_OVERRIDES)[number];

export const SCREENING_VERDICTS = ["met", "partial", "not_found"] as const;

/** "Not found" means the CV doesn't show it, never that the person lacks it. */
export type ScreeningVerdict = (typeof SCREENING_VERDICTS)[number];

export const FILTERED_VIEWS = ["recommended", "review", "progress", "all"] as const;

export type FilteredView = (typeof FILTERED_VIEWS)[number];

/** One of the job's requirements against the CV. */
export interface ScreeningAssessment {
  part: ScreeningPart;
  requirement: string;
  verdict: ScreeningVerdict;
  /** The CV's own words. */
  evidence: string | null;
  note: string;
}

/** 0 to 1 for each part; null when there was nothing to judge. */
export type ScreeningPartScores = Record<ScreeningPart, number | null>;

export interface CvScreeningRow {
  id: string;
  score: number | null;
  part_required: number | null;
  part_experience: number | null;
  part_preferred: number | null;
  part_portfolio: number | null;
  part_qualifications: number | null;
  assessments: ScreeningAssessment[];
  matched_skills: string[];
  experience_years: number | null;
  experience_summary: string | null;
  summary: string;
  needs_review: boolean;
  review_reasons: string[];
  created_at: Date;
  criteria_version: number;
  min_experience_years: number | null;
  requested_by_name: string | null;
}

export interface CvScreening {
  id: string;
  score: number | null;
  parts: ScreeningPartScores;
  assessments: ScreeningAssessment[];
  matchedSkills: string[];
  experienceYears: number | null;
  minExperienceYears: number | null;
  experienceSummary: string | null;
  summary: string;
  needsReview: boolean;
  reviewReasons: string[];
  criteriaVersion: number;
  /** Who asked for a recheck; null when it ran by itself. */
  requestedByName: string | null;
  createdAt: Date;
}

export interface ScreeningTask {
  status: ScreeningTaskStatus;
  /** Why it needs a person, in words HR can act on. */
  error: string | null;
}
