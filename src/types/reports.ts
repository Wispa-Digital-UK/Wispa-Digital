import type { GivenLinks } from "@/types/hiring";
import type { HiringProgress } from "@/types/models/hiring";
import type { ApplicationStatus } from "@/types/models/inbox";
import type { ScoreResult, ScoringSetup, Suggestion } from "@/types/models/scoring";

// --- A job's hiring report -----------------------------------------------------------

export const REPORT_VIEWS = ["summary", "evaluation", "matrix", "rubric", "duplicates"] as const;

export type ReportView = (typeof REPORT_VIEWS)[number];

/** A tick is ✓ or ✗; text is never read as a formula, whatever it starts with. */
export type ReportCell = string | number | boolean | null;

export interface ReportColumn {
  label: string;
  kind: "text" | "number" | "percent" | "tick";
  /** Long text, given more room. */
  long?: boolean;
}

export interface ReportTable {
  columns: ReportColumn[];
  rows: ReportCell[][];
  /** Where each row's person is, for the screen; the Excel file leaves it out. */
  links?: string[];
}

export interface HiringReport {
  title: string;
  /** Where and when it comes from, under the title. */
  subtitle: string;
  summary: { metrics: ReportTable; top: ReportTable };
  evaluation: ReportTable;
  matrix: ReportTable;
  rubric: { categories: ReportTable; rules: ReportTable; notes: string };
  duplicates: ReportTable;
}

/** One application of a job, with its current score. */
export interface ReportPerson extends GivenLinks {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  /** The file their score is from. */
  cvFilename: string | null;
  /** The other files they sent for this job. */
  otherFiles: string[];
  status: ApplicationStatus;
  progress: HiringProgress | null;
  createdAt: Date;
  total: number | null;
  suggestion: Suggestion | null;
  result: ScoreResult | null;
  /** How close the CV is to the job by the second check; it only orders equal scores. */
  secondCheck: number | null;
}

export type ReportPersonRow = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  location: string | null;
  linkedin_url: string | null;
  github_url: string | null;
  portfolio_url: string | null;
  cv_filename: string | null;
  other_files: string[];
  status: ApplicationStatus;
  hiring_progress: HiringProgress | null;
  created_at: Date;
  total: number | null;
  suggestion: Suggestion | null;
  result: ScoreResult | null;
  second_check: number | null;
};

export type ScoredPerson = ReportPerson & { total: number; suggestion: Suggestion; result: ScoreResult };

export interface ReportJob {
  title: string;
  slug: string;
  positions: number;
  setup: ScoringSetup;
}

export interface ReportSource {
  job: ReportJob;
  people: ReportPerson[];
}

/** A job to pick; `approved` ones have a report. */
export interface ReportJobOption {
  id: string;
  label: string;
  approved: boolean;
}

export interface Comparison {
  jobTitle: string;
  setup: ScoringSetup;
  people: ScoredPerson[];
}

// --- Excel ---------------------------------------------------------------------------

export interface SheetCell {
  value: ReportCell;
  style: "text" | "header" | "title" | "percent" | "bold";
}

export interface Sheet {
  name: string;
  /** In characters. */
  widths: number[];
  rows: (SheetCell | null)[][];
  /** Rows and columns that stay in view. */
  freeze?: { rows: number; columns: number };
}

// --- Components ----------------------------------------------------------------------

export interface ReportTableViewProps {
  caption: string;
  table: ReportTable;
  /** Columns that stay in view while the rest scrolls sideways; 0 for a table that fits. */
  sticky?: 0 | 2;
  sortable?: boolean;
}

export interface ReportCellViewProps {
  value: ReportCell;
  kind: ReportColumn["kind"];
}

export interface JobPickerProps {
  jobs: ReportJobOption[];
  job: string;
  view: ReportView;
}

export interface CompareTableProps {
  comparison: Comparison;
}
