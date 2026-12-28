import type { ScreeningPartConfig } from "@/types/hiring";
import type { ScreeningPart, ScreeningWeights } from "@/types/models/hiring";
import type { FilteredView, ScreeningVerdict } from "@/types/models/screening";
import type { ScoreBand } from "@/types/screening";
import type { BadgeTone } from "@/types/ui";

/** The parts a CV match is made of, in the order HR sees them, and what each is judged on. */
export const screeningParts: Record<ScreeningPart, ScreeningPartConfig> = {
  required: { label: "Required skills", field: "weightRequired" },
  experience: { label: "Years of experience", field: "weightExperience" },
  preferred: { label: "Preferred skills", field: "weightPreferred" },
  portfolio: { label: "Portfolio and projects", field: "weightPortfolio" },
  qualifications: { label: "Certifications and qualifications", field: "weightQualifications" },
};

/** How much each part counts until HR changes it. Always 100 in all. */
export const DEFAULT_SCREENING_WEIGHTS: ScreeningWeights = { required: 40, experience: 25, preferred: 15, portfolio: 10, qualifications: 10 };

/** Candidates scoring this or more are recommended, unless the job says otherwise. */
export const DEFAULT_RECOMMENDED_SCORE = 60;

export const MAX_SCREENING_QUESTIONS = 5;
export const MAX_ANSWER_LENGTH = 1000;

/** What each verdict is worth. */
export const VERDICT_POINTS: Record<ScreeningVerdict, number> = { met: 1, partial: 0.5, not_found: 0 };

export const screeningVerdicts: Record<ScreeningVerdict, { label: string; tone: BadgeTone }> = {
  met: { label: "Matches", tone: "success" },
  partial: { label: "Partly", tone: "warning" },
  not_found: { label: "Not in the CV", tone: "neutral" },
};

/** What a score is called, best first. */
export const SCREENING_BANDS: readonly ScoreBand[] = [
  { from: 90, label: "Excellent Match", tone: "success", className: "text-emerald-500 dark:text-emerald-300" },
  { from: 75, label: "Strong Match", tone: "accent", className: "text-cyan-600 dark:text-cyan-300" },
  { from: 60, label: "Potential Match", tone: "warning", className: "text-amber-600 dark:text-amber-300" },
  { from: 0, label: "Lower Match", tone: "neutral", className: "text-ink-500" },
];

/** A strong match or better, for the Overview's count. */
export const STRONG_SCORE = 75;

/** Tries before a CV is handed to a person. */
export const MAX_SCREENING_ATTEMPTS = 3;

/** The Filtered Candidates tabs, with who is on each and what it says when it is empty. */
export const filteredViews: Record<FilteredView, { label: string; hint: string; empty: string }> = {
  recommended: { label: "Recommended", hint: "The best matches, highest score first. Press Shortlist on the ones you like.", empty: "Nobody reaches the job’s score yet. Everyone else is under All screened, and in Applicants." },
  review: { label: "Needs review", hint: "These CVs couldn’t be read properly, or something looks odd. Open each one and decide yourself.", empty: "No CV is waiting for a person to read it." },
  progress: { label: "In progress", hint: "These CVs are being checked now. They move to another tab by themselves.", empty: "Nothing is being checked right now." },
  all: { label: "All screened", hint: "Every CV that was checked or is waiting, low scores too, and anyone HR added or kept out.", empty: "No CV has been checked yet. Switch on CV screening in a job, and new applicants appear here." },
};
