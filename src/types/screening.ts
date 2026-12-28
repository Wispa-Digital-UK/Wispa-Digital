import type { ChildrenProps } from "@/types/common";
import type { ScreeningWeights } from "@/types/models/hiring";
import type { Application, ApplicationRow } from "@/types/models/inbox";
import type {
  CvScreening,
  CvScreeningRow,
  FilteredView,
  ScreeningAssessment,
  ScreeningOverride,
  ScreeningPartScores,
  ScreeningTask,
  ScreeningTaskStatus,
} from "@/types/models/screening";
import type { EntityOption } from "@/types/services";
import type { SelectOption } from "@/types/common";
import type { BadgeTone } from "@/types/ui";
import type { FilteredFiltersInput } from "@/types/validations";

// --- Reading and comparing a CV ----------------------------------------------------

/** A CV's text, or why a person has to look at the file instead. */
export type CvText = { ok: true; text: string } | { ok: false; reason: string };

/** Who the CV belongs to, so their details can be taken out before it is compared. */
export interface CvOwner {
  name: string;
  email: string;
  phone: string | null;
}

/** Everything the comparison is based on, with personal details already out. */
export interface CvMaterial {
  cv: string;
  coverLetter: string | null;
  answers: string | null;
  /** The portfolio link they gave, by its site only. */
  portfolio: string | null;
}

/** One word or name in a text, under the name used for everything that means the same. */
export interface CvTerm {
  name: string;
  raw: string;
  start: number;
  end: number;
}

/** A place in the CV that shows something sought. */
export interface CvHit {
  name: string;
  /** Its position in words. */
  place: number;
  start: number;
  end: number;
  /** Denied: "no experience with X". Basic: "beginner in X". */
  strength: "clear" | "basic" | "denied";
  /** The CV's own word when it only implies what is sought: GitHub Actions, for CI/CD. */
  through: string | null;
}

export type RequirementMatch = Pick<ScreeningAssessment, "verdict" | "evidence" | "note">;

export interface CvYears {
  years: number;
  from: "dates" | "stated";
}

/** A CV compared with its job, ready to save. */
export interface CvAssessment {
  parts: ScreeningPartScores;
  assessments: ScreeningAssessment[];
  matchedSkills: string[];
  experienceYears: number | null;
  experienceSummary: string | null;
  summary: string;
  reviewReasons: string[];
}

export interface ScoreBand {
  /** The lowest score in the band. */
  from: number;
  label: string;
  tone: BadgeTone;
  /** The ring and number colour. */
  className: string;
}

// --- The background worker ---------------------------------------------------------

export interface ClaimedTaskRow {
  application_id: string;
  required_skills: string[];
  preferred_skills: string[];
  min_experience_years: number | null;
  certifications: string[];
  qualifications: string[];
  portfolio: string[];
  name: string;
  email: string;
  phone: string | null;
  cover_letter: string | null;
  portfolio_url: string | null;
  screening_answers: Application["screeningAnswers"];
  cv_path: string | null;
}

/** What became of one CV: a result, or why not. It goes to a person, or is tried again. */
export type CvOutcome = { id: string; kind: "done"; assessment: CvAssessment } | { id: string; kind: "review" | "retry"; reason: string };

export interface ScreeningRun {
  /** Another run was still going, so this one did nothing. */
  busy: boolean;
  saved: number;
  /** Need a person: unreadable CVs, and ones that kept failing. */
  review: number;
  problem: string | null;
}

/** What saving a job set off: its CVs checked for the first time, checked again, or nothing. */
export type CvsQueued = "first" | "again" | null;

// --- HR's screens ------------------------------------------------------------------

export type FilteredFilters = Partial<FilteredFiltersInput>;

export type FilteredCounts = Record<FilteredView, number>;

export interface FilteredCandidateRow extends ApplicationRow {
  score: number | null;
  matched_skills: string[] | null;
  assessments: ScreeningAssessment[] | null;
  experience_years: number | null;
  match_summary: string | null;
  needs_review: boolean | null;
  review_reasons: string[] | null;
  analysed_at: Date | null;
  task_status: ScreeningTaskStatus | null;
  task_error: string | null;
  screening_override: ScreeningOverride | null;
}

export interface FilteredCandidate extends Application {
  score: number | null;
  matchedSkills: string[];
  /** Required skills and certifications the CV doesn't show. */
  missing: string[];
  experienceYears: number | null;
  matchSummary: string | null;
  reviewReasons: string[];
  analysedAt: Date | null;
  task: ScreeningTask | null;
  override: ScreeningOverride | null;
}

export interface FilteredList {
  items: FilteredCandidate[];
  counts: FilteredCounts;
  total: number;
  page: number;
  pageSize: number;
}

/** How far one job's CVs are. `total` is everyone who may be screened. */
export interface JobScreeningProgress {
  jobId: string;
  title: string;
  enabled: boolean;
  total: number;
  analysed: number;
  waiting: number;
  running: number;
  review: number;
  /** Compared with criteria that have changed since. */
  outdated: number;
  /** Applied without being told about the check, so left out. */
  notAllowed: number;
}

export interface ScreeningOverview {
  applicants: number;
  waiting: number;
  running: number;
  analysed: number;
  strong: number;
  review: number;
  shortlisted: number;
  upcomingInterviews: number;
}

export interface ScreeningHealth {
  lastRunAt: Date | null;
  problem: string | null;
}

/** Everything about one candidate's match, for their drawer and profile. */
export interface CvMatch {
  jobId: string | null;
  enabled: boolean;
  allowed: boolean;
  recommendedScore: number;
  weights: ScreeningWeights;
  override: ScreeningOverride | null;
  overrideByName: string | null;
  overrideAt: Date | null;
  task: ScreeningTask | null;
  /** Newest first; the first is the current one. */
  screenings: CvScreening[];
  /** The job's criteria changed after the current result. */
  outdated: boolean;
}

export interface CvMatchRow {
  job_id: string | null;
  enabled: boolean | null;
  screening_allowed: boolean;
  recommended_score: number | null;
  weight_required: number | null;
  weight_experience: number | null;
  weight_preferred: number | null;
  weight_portfolio: number | null;
  weight_qualifications: number | null;
  current_version: number | null;
  screening_override: ScreeningOverride | null;
  override_by_name: string | null;
  screening_override_at: Date | null;
  task_status: ScreeningTaskStatus | null;
  task_error: string | null;
  screenings: (Omit<CvScreeningRow, "created_at"> & { created_at: string })[] | null;
}

// --- Components ----------------------------------------------------------------------

export interface MatchScoreProps {
  score: number | null;
  size?: "sm" | "lg";
}

export interface SkillChipsProps {
  label: string;
  items: string[];
  tone: "matched" | "missing";
  /** The rest are counted. */
  limit?: number;
}

export interface FilteredFilterBarProps {
  filters: FilteredFilters;
  departments: SelectOption[];
  jobs: EntityOption[];
  resetHref: string;
}

export interface FilteredCandidateCardProps {
  candidate: FilteredCandidate;
  openHref: string;
  canEdit: boolean;
  canSchedule: boolean;
}

export interface ShortlistBoxProps {
  applicationId: string;
  name: string;
}

export interface ScreeningProgressProps {
  jobs: JobScreeningProgress[];
  health: ScreeningHealth;
  canRun: boolean;
}

export interface JobProgressRowProps {
  job: JobScreeningProgress;
  canRun: boolean;
}

export interface ScreeningSummaryProps {
  overview: ScreeningOverview;
  jobs: JobScreeningProgress[];
}

export interface CvMatchPanelProps {
  applicationId: string;
  match: CvMatch;
  canEdit: boolean;
}

export type MatchDecisionProps = Omit<CvMatchPanelProps, "canEdit">;

export interface ApplicationIdProps {
  applicationId: string;
}

export interface CvResultProps {
  screening: CvScreening;
  weights: ScreeningWeights;
}

export interface MatchHistoryProps {
  screenings: CvScreening[];
}

export interface MatchNoticeProps extends ChildrenProps {
  tone: "info" | "warning";
}

export type FilteredQuery = FilteredFilters & { open?: string; page?: number };

