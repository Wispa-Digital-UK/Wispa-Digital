import { SCREENING_BANDS } from "@/config/screening";
import type { ScreeningPart, ScreeningWeights } from "@/types/models/hiring";
import type { CvScreening, ScreeningAssessment, ScreeningTask } from "@/types/models/screening";
import type { FilteredCandidate, ScoreBand } from "@/types/screening";

export const scoreBand = (score: number): ScoreBand => SCREENING_BANDS.find((band) => score >= band.from) ?? SCREENING_BANDS[SCREENING_BANDS.length - 1];

/** The must-haves a CV doesn't show, for the list. */
export const missingFrom = (assessments: ScreeningAssessment[]): string[] =>
  assessments.filter((item) => item.verdict === "not_found" && item.part === "required").map((item) => item.requirement);

/** On its way to a result, rather than waiting for a person. */
export const isChecking = (task: Pick<ScreeningTask, "status"> | null): boolean => task?.status === "queued" || task?.status === "checking";

/**
 * Whether a part counts for this job at all. A part the job lists nothing for has no value; experience also has none
 * when the CV doesn't make the years clear, which is something else.
 */
export const partIsUsed = (part: ScreeningPart, screening: Pick<CvScreening, "parts" | "minExperienceYears">, weights: ScreeningWeights): boolean =>
  weights[part] > 0 && (screening.parts[part] !== null || (part === "experience" && Boolean(screening.minExperienceYears)));

/** Who or what asked for a check. `earlier` is the one before it. Automatic checks have no name on them. */
export function checkedHow(screening: Pick<CvScreening, "requestedByName" | "criteriaVersion">, earlier?: Pick<CvScreening, "criteriaVersion">): string {
  if (screening.requestedByName) return `Checked by ${screening.requestedByName}`;
  return earlier && earlier.criteriaVersion < screening.criteriaVersion ? "Rechecked automatically: the job’s requirements changed" : "Checked automatically";
}

/** For someone in the list only because of HR's own say: their CV was never checked and isn't about to be. */
export const uncheckedLabel = (candidate: Pick<FilteredCandidate, "score" | "analysedAt" | "task" | "override">): string | null => {
  if (candidate.score !== null || candidate.analysedAt || candidate.task) return null;
  return candidate.override === "exclude" ? "Not checked, kept out by HR" : "Not checked, added by HR";
};
