import type { InterviewFeedback, Recommendation } from "@/types/models/hiring";

/** The average of the three ratings, to one decimal; null without them. */
export function averageRating(ratings: InterviewFeedback["ratings"]): number | null {
  if (!ratings) return null;
  const all = Object.values(ratings);
  return Math.round((all.reduce((sum, value) => sum + value, 0) / all.length) * 10) / 10;
}

/** What they wrote. Earlier feedback had strengths and concerns apart, so its author updates them as one. */
export const feedbackComments = ({ comments, strengths, concerns }: Pick<InterviewFeedback, "comments" | "strengths" | "concerns">): string | null =>
  comments ?? ([strengths ? `Strengths: ${strengths}` : "", concerns ? `Concerns: ${concerns}` : ""].filter(Boolean).join("\n\n") || null);

const YES: readonly Recommendation[] = ["proceed", "hire", "strong_hire"];
const NO: readonly Recommendation[] = ["reject", "no_hire"];

/** Whether a round's feedback gives the go-ahead for the next one: someone says yes and nobody says no. */
export const givesGoAhead = (recommendations: readonly Recommendation[]): boolean =>
  recommendations.some((item) => YES.includes(item)) && !recommendations.some((item) => NO.includes(item));

/** What stands in the way of booking `round`, in words; null when nothing does. The first round needs no go-ahead. */
export function roundProblem(round: number, before: readonly Recommendation[]): string | null {
  if (round <= 1 || givesGoAhead(before)) return null;
  return before.length ? `Round ${round - 1} feedback doesn’t say Proceed.` : `There is no feedback from round ${round - 1} yet.`;
}
