import { suggestions, TOTAL_POINTS } from "@/config/scoring";
import type { Suggestion } from "@/types/models/scoring";
import type { ScreeningPart, ScreeningWeights } from "@/types/models/hiring";
import type { CvScreening, ScreeningAssessment, ScreeningTask } from "@/types/models/screening";
import type { FilteredCandidate } from "@/types/screening";

/** The must-haves a CV doesn't show, for the list. */
export const missingFrom = (assessments: ScreeningAssessment[]): string[] =>
  assessments.filter((item) => item.verdict === "not_found" && item.part === "required").map((item) => item.requirement);

/** What is suggested, as HR reads it. It is always said to be a suggestion. */
export const suggestionText = (suggestion: Suggestion): string => (suggestion === "check" ? suggestions.check.label : `Suggested: ${suggestions[suggestion].label}`);

/** "96 of 100", or "81 to 96 of 100" while facts are missing. */
export const scoreText = (total: number, high: number = total): string => `${total}${high > total ? ` to ${high}` : ""} of ${TOTAL_POINTS}`;

/** On its way to a result, rather than waiting for a person. */
export const isChecking = (task: Pick<ScreeningTask, "status"> | null): boolean => task?.status === "queued" || task?.status === "checking";

/**
 * Whether a part counts for this job at all. A part the job lists nothing for has no value; experience also has none
 * when the CV doesn't make the years clear, which is something else.
 */
export const partIsUsed = (part: ScreeningPart, screening: Pick<CvScreening, "parts" | "minExperienceYears">, weights: ScreeningWeights): boolean =>
  weights[part] > 0 && (screening.parts[part] !== null || (part === "experience" && Boolean(screening.minExperienceYears)));

/** Who or what asked for a check. `earlier` is the one before it. Automatic checks have no name on them. */
export function checkedHow(screening: Pick<CvScreening, "requestedByName" | "criteriaVersion" | "scored">, earlier?: Pick<CvScreening, "criteriaVersion" | "scored">): string {
  if (screening.scored?.result.corrected) return `Facts checked${screening.requestedByName ? ` by ${screening.requestedByName}` : ""}`;
  if (screening.requestedByName) return `Checked by ${screening.requestedByName}`;
  if (screening.scored && earlier && earlier.scored?.version !== screening.scored.version) return "Rechecked automatically: the scoring setup changed";
  return (earlier?.criteriaVersion ?? 0) < (screening.criteriaVersion ?? 0) && earlier ? "Rechecked automatically: the job’s requirements changed" : "Checked automatically";
}

/** For someone in the list only because of HR's own say: their CV was never checked and isn't about to be. */
export const uncheckedLabel = (candidate: Pick<FilteredCandidate, "score" | "analysedAt" | "task" | "override">): string | null => {
  if (candidate.score !== null || candidate.analysedAt || candidate.task) return null;
  return candidate.override === "exclude" ? "Not checked, kept out by HR" : "Not checked, added by HR";
};
