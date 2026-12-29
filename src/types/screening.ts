import type { ChildrenProps } from "@/types/common";
import type { BulkPerson } from "@/types/hiring";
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
import type { CvFacts, ScoringSetup, Suggestion } from "@/types/models/scoring";
import type { Scored } from "@/types/scoring";
import type { EntityOption } from "@/types/services";
import type { SelectOption } from "@/types/common";
import type { BetterJob } from "@/types/second-check";
import type { FilteredFiltersInput } from "@/types/validations";

// --- Reading and comparing a CV ----------------------------------------------------

/** A CV's text, or why a person has to look at the file instead. */
export type CvText = { ok: true; text: string; /** LinkedIn and GitHub pages behind words such as "LinkedIn", which aren't in the text. */ links: string[] } | { ok: false; reason: string; /** A person can still open and read it. */ opens: boolean };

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

// --- The background worker ---------------------------------------------------------

export interface ClaimedTaskRow {
  application_id: string;
  /** The setup in use; without one, the criteria the job had before. */
  setup: ScoringSetup | null;
  corrections: Partial<CvFacts> | null;
  required_skills: string[] | null;
  preferred_skills: string[] | null;
  min_experience_years: number | null;
  certifications: string[] | null;
  qualifications: string[] | null;
  portfolio: string[] | null;
  name: string;
  email: string;
  phone: string | null;
  cover_letter: string | null;
  portfolio_url: string | null;
  screening_answers: Application["screeningAnswers"];
  cv_path: string | null;
}

/** What became of one CV: a result, or why not. It goes to a person, or is tried again. */
export type CvOutcome = { id: string; kind: "scored"; scored: Scored } | { id: string; kind: "done"; assessment: CvAssessment } | { id: string; kind: "review" | "retry"; reason: string };

export interface ScreeningRun {
  /** Another run was still going, so this one did nothing. */
  busy: boolean;
  saved: number;
  /** Need a person: unreadable CVs, and ones that kept failing. */
  review: number;
  problem: string | null;
}

// --- HR's screens ------------------------------------------------------------------

export type FilteredFilters = Partial<FilteredFiltersInput>;

export type FilteredCounts = Record<FilteredView, number>;

export interface FilteredCandidateRow extends ApplicationRow {
  disagrees: boolean;
  better_job: BetterJob | null;
  missing_skills: string[] | null;
  facts_to_check: number | null;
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
  matchedSkills: string[];
  /** Must-have skills the CV doesn't show. */
  missing: string[];
  experienceYears: number | null;
  matchSummary: string | null;
  reviewReasons: string[];
  analysedAt: Date | null;
  factsToCheck: number;
  task: ScreeningTask | null;
  override: ScreeningOverride | null;
  /** The second check goes against the suggestion. */
  disagrees: boolean;
  betterJob: BetterJob | null;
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
  /** Has an approved scoring setup. Without one its CVs keep their old score. */
  approved: boolean;
  /** Scored with a setup that has changed since. */
  outdated: number;
  /** Applied without being told about the check, so left out. */
  notAllowed: number;
}

export interface ScreeningOverview {
  applicants: number;
  waiting: number;
  running: number;
  analysed: number;
  accept: number;
  check: number;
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
  /** The job has an approved scoring setup. */
  approved: boolean;
  weights: ScreeningWeights;
  override: ScreeningOverride | null;
  overrideByName: string | null;
  overrideAt: Date | null;
  task: ScreeningTask | null;
  /** Newest first; the first is the current one. */
  screenings: CvScreening[];
  /** The job's setup changed after the current result. */
  outdated: boolean;
  /** The second check goes against the suggestion. */
  disagrees: boolean;
  betterJob: BetterJob | null;
  /** The best-scoring other person of this job still in New. */
  next: { id: string; name: string } | null;
}

export interface CvMatchRow {
  job_id: string | null;
  enabled: boolean | null;
  screening_allowed: boolean;
  approved: boolean;
  outdated: boolean | null;
  disagrees: boolean;
  better_job: BetterJob | null;
  next: { id: string; name: string } | null;
  weight_required: number | null;
  weight_experience: number | null;
  weight_preferred: number | null;
  weight_portfolio: number | null;
  weight_qualifications: number | null;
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
  suggestion?: Suggestion | null;
  /** From before the job had a scoring setup: a percentage. */
  old?: boolean;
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

export interface ShortlistBarProps {
  people: BulkPerson[];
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
  name: string;
  match: CvMatch;
  canEdit: boolean;
  canDecide: boolean;
}

export type MatchDecisionProps = Pick<CvMatchPanelProps, "applicationId" | "match">;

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

