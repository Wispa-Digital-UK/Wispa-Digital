import type { DragHandleProps } from "@/types/admin";
import type { Application, ApplicationStatus } from "@/types/models/inbox";
import type { CategoryScore, CvFact, CvFacts, CvProfile, DecisionKind, EvidenceRules, EducationRules, JobScoringRow, ScoreResult, ScoringCategory, ScoringSetup, ScoringSkill, Suggestion } from "@/types/models/scoring";
import type { ScoredCv } from "@/types/models/screening";
import type { CvMatch } from "@/types/screening";
import type { EntityOption } from "@/types/services";
import type { BadgeTone } from "@/types/ui";

// --- Reading a CV ------------------------------------------------------------------

export type CvSectionKind = "summary" | "projects" | "experience" | "skills" | "education" | "other";

export interface CvSection {
  kind: CvSectionKind;
  text: string;
}

/** A word or sign a match is made on, the same for CVs and for the words HR typed. */
export interface CleanWord {
  word: string;
  start: number;
  end: number;
}

export interface TextMatch {
  start: number;
  end: number;
}

/** One job in a CV: its months, whether it was an internship, and its own lines. */
export interface CvJob {
  start: number;
  end: number;
  internship: boolean;
  text: string;
}

export interface FactsRead {
  facts: CvFacts;
  quotes: Partial<Record<CvFact, string>>;
}

/** A CV as the score needs it. `raw` still has the person's details; the rest doesn't. */
export interface CvForScoring {
  sections: CvSection[];
  /** Their cover letter and answers, which earn no points. */
  answers: string;
  facts: FactsRead;
  profile: CvProfile;
}

// --- The score ---------------------------------------------------------------------

export interface ScoreTotal {
  categories: CategoryScore[];
  total: number;
}

export interface Scored {
  total: number;
  high: number;
  suggestion: Suggestion;
  result: ScoreResult;
  /** Why a person should read the CV whatever the score. */
  reviewReasons: string[];
}

/** The current result of an application, with the setup it was scored by. */
export interface CurrentResultRow {
  job_id: string;
  scoring_id: string;
  setup: ScoringSetup;
  result: ScoreResult;
  review_reasons: string[];
  /** The score of a joined application that this one repeats. */
  source_id: string | null;
}

/** A result on its way to the history. */
export interface ScoredToSave {
  applicationId: string;
  jobId: string;
  scoringId: string;
  requestedBy: string | null;
  /** The score of a joined application that this one is about, when it isn’t the application’s own CV. */
  sourceId?: string | null;
  scored: Scored;
}

/** The score in words, made from the job's own categories and skills. */
export interface ScoreStory {
  strengths: string[];
  gaps: string[];
  concerns: string[];
  next: string;
}

export interface SuggestionConfig {
  /** In lists and on badges. */
  label: string;
  /** The full wording, in reports. */
  report: string;
  tone: BadgeTone;
  /** The score's ring and number. */
  ring: string;
}

export interface FactConfig {
  label: string;
  hint?: string;
}

// --- Setup screen ------------------------------------------------------------------

/** One job's setup as HR sees it: the draft being written and what is in use. */
export interface JobScoring {
  setup: ScoringSetup;
  /** The version in use; 0 before the first approval. */
  version: number;
  approvedAt: Date | null;
  approvedByName: string | null;
  /** There are changes that aren't approved. */
  draft: boolean;
  /** CVs for this job are checked as they come in. */
  checking: boolean;
  /** Made from the job's earlier screening settings, for HR to finish. */
  fromOld: boolean;
}

/** A job with its draft, its setup in use and the skills it was screened for before setups existed. */
export type ScoringStateRow = {
  title: string;
  slug: string;
  checking: boolean;
  draft: JobScoringRow | null;
  approved: JobScoringRow | null;
  required: string[] | null;
  preferred: string[] | null;
};

/** What approving a setup, or switching the check, set off. */
export interface ApprovedScoring {
  slug: string;
  /** CVs on their way to a new score. */
  queued: number;
  /** False when it was the setup already in use. */
  changed: boolean;
  checking: boolean;
}

/** Another job's setup, to start from. */
export type SetupChoice = EntityOption & { setup: ScoringSetup };

export interface SetupProblem {
  message: string;
  /** The category it is about. */
  category?: string;
}

export type SetupChange =
  | { type: "replace"; setup: ScoringSetup }
  | { type: "limits"; values: Partial<Pick<ScoringSetup, "acceptFrom" | "holdFrom" | "maxYears" | "listedCredit" | "acceptMatch" | "rejectMatch">> }
  | { type: "evidence"; values: Partial<EvidenceRules> }
  | { type: "education"; values: Partial<EducationRules> }
  | { type: "add-category"; from: ScoringCategory["from"] }
  | { type: "category"; key: string; values: Partial<Omit<ScoringCategory, "key" | "skills">> }
  | { type: "remove-category"; key: string }
  /** Up is -1, down is 1. */
  | { type: "move-category"; key: string; by: number }
  | { type: "add-skill"; category: string }
  | { type: "skill"; category: string; key: string; values: Partial<Omit<ScoringSkill, "key">> }
  | { type: "remove-skill"; category: string; key: string };

export interface ScoringSetupFormProps {
  jobId: string;
  scoring: JobScoring;
  /** Other jobs with a setup to copy. */
  others: SetupChoice[];
}

export interface SetupEditorProps {
  change: (change: SetupChange) => void;
  disabled: boolean;
}

export interface ScoringLimitsProps extends SetupEditorProps {
  setup: ScoringSetup;
}

export interface ScoringCategoryCardProps extends SetupEditorProps {
  category: ScoringCategory;
  setup: ScoringSetup;
  problems: string[];
  handle: DragHandleProps;
}

export interface ScoringSkillRowProps extends SetupEditorProps {
  category: string;
  skill: ScoringSkill;
}

export interface EvidenceFieldsProps extends SetupEditorProps {
  rules: EvidenceRules;
}

export interface EducationFieldsProps extends SetupEditorProps {
  rules: EducationRules;
}

export interface NumberInputProps {
  id: string;
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  hint?: string;
  step?: number;
  max?: number;
  disabled?: boolean;
  hideLabel?: boolean;
  placeholder?: string;
}

export interface WordsInputProps {
  id: string;
  label: string;
  value: string[];
  onChange: (value: string[]) => void;
  hint?: string;
  placeholder?: string;
  disabled?: boolean;
}

export interface SkillSwitchProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled: boolean;
}

export interface CheckSwitchProps {
  jobId: string;
  checking: boolean;
}

export interface PointsTotalProps {
  used: number;
  of: number;
}

/** What a setup would suggest for the job's CVs, worked out without saving anything. */
export interface ScoringPreview {
  counts: Record<Suggestion, number>;
  /** CVs scored for it. */
  checked: number;
  /** CVs that could not be opened, and people without one. */
  unread: number;
  /** Everyone the setup would score. More than were looked at when a job has very many. */
  total: number;
}

export interface ApproveScoringDialogProps {
  jobId: string;
  setup: ScoringSetup;
  pending: boolean;
  onCancel: () => void;
  onApprove: () => void;
}

export interface SetupStartProps {
  others: SetupChoice[];
  onUse: (setup: ScoringSetup) => void;
  disabled: boolean;
}

export interface ScoringLinkCardProps {
  jobId: string | null;
  scoring: Pick<JobScoring, "version" | "draft" | "checking"> | null;
}

// --- Decisions ---------------------------------------------------------------------

export interface DecisionRow {
  id: string;
  from_stage: ApplicationStatus;
  to_stage: ApplicationStatus;
  kind: DecisionKind;
  suggestion: Suggestion | null;
  total: number | null;
  against: boolean;
  reason: string | null;
  decided_by_name: string;
  created_at: Date;
}

export interface Decision {
  id: string;
  from: ApplicationStatus;
  to: ApplicationStatus;
  kind: DecisionKind;
  suggestion: Suggestion | null;
  total: number | null;
  against: boolean;
  reason: string | null;
  byName: string;
  at: Date;
}

/** Someone about to be moved. */
export type MovedPerson = Pick<Application, "name" | "status" | "suggestion">;

/** Where someone is, as the rule for moving them needs it. */
export interface StagePlace {
  status: ApplicationStatus;
  /** For someone rejected or withdrawn: the stage they were in before. */
  cameFrom: ApplicationStatus | null;
  hired: boolean;
}

/** A move waiting for its reason. */
export interface ReasonAsked {
  to: ApplicationStatus;
  names: string[];
  /** How many of them the move goes against the suggestion for. */
  against: number;
  /** How many of them it takes back to an earlier stage. */
  back: number;
}

export type AskedBulkMove = ReasonAsked & { ids: string[] };

export interface ReasonDialogProps {
  asked: ReasonAsked | null;
  pending: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}

export interface DecisionBoxProps {
  application: Pick<Application, "score" | "oldScoring">;
  /** Null while it loads. */
  match: CvMatch | null;
  canEdit: boolean;
  canDecide: boolean;
  /** Where `match.next` opens. */
  nextHref: string | null;
}

export interface DecisionListProps {
  decisions: Decision[];
}

// --- One candidate's score -----------------------------------------------------------

export interface ScorePanelProps {
  applicationId: string;
  scored: ScoredCv;
  /** A person has to read the CV and say its facts are right. */
  toConfirm: boolean;
  canEdit: boolean;
}

export interface CategoryBarsProps {
  categories: CategoryScore[];
}

export interface StoryListProps {
  title: string;
  items: string[];
  tone: "good" | "gap" | "concern";
  /** Said when there are none. */
  empty: string;
}

export interface FactsFormProps {
  applicationId: string;
  result: ScoreResult;
  setup: ScoringSetup;
}

export interface FactFieldProps {
  fact: CvFact;
  value: CvFacts[CvFact];
  unclear: boolean;
  quote?: string;
  max?: number;
}

export interface SkillFindingListProps {
  skills: SkillFindingGroup[];
}

export interface SkillFindingGroup {
  category: CategoryScore;
  skills: ScoreResult["skills"];
}

export interface SuggestionBadgeProps {
  suggestion: Suggestion | null;
  className?: string;
}
