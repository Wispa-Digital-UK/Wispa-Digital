import { DEFAULT_RECOMMENDED_SCORE, DEFAULT_SCREENING_WEIGHTS } from "@/config/screening";
import { SCREENING_PARTS, type JobScreening, type ScreeningAnswer, type ScreeningCriteria, type ScreeningWeights } from "@/types/models/hiring";

/** What a job without saved settings starts from: switched off, with the suggested weights and nothing to look for. */
export const blankScreening = (): JobScreening => ({
  enabled: false,
  weights: { ...DEFAULT_SCREENING_WEIGHTS },
  recommendedScore: DEFAULT_RECOMMENDED_SCORE,
  criteria: { requiredSkills: [], preferredSkills: [], minExperienceYears: null, certifications: [], qualifications: [], portfolio: [] },
  version: 0,
});

export const weightTotal = (weights: ScreeningWeights): number => SCREENING_PARTS.reduce((total, part) => total + weights[part], 0);

const sameList = (a: string[], b: string[]) => a.length === b.length && a.every((item, index) => item === b[index]);

/** Whether a CV would be compared with the same things, so an unchanged job doesn't get a new criteria version. */
export const sameCriteria = (a: ScreeningCriteria, b: ScreeningCriteria): boolean =>
  a.minExperienceYears === b.minExperienceYears &&
  sameList(a.requiredSkills, b.requiredSkills) &&
  sameList(a.preferredSkills, b.preferredSkills) &&
  sameList(a.certifications, b.certifications) &&
  sameList(a.qualifications, b.qualifications) &&
  sameList(a.portfolio, b.portfolio);

export const sameScreening = (a: JobScreening, b: JobScreening): boolean =>
  a.enabled === b.enabled &&
  a.recommendedScore === b.recommendedScore &&
  SCREENING_PARTS.every((part) => a.weights[part] === b.weights[part]) &&
  sameCriteria(a.criteria, b.criteria);

/**
 * The answers to the questions a job asks now, in its order and wording. Null when one is missing: left empty, or
 * the job's questions changed while the form was open.
 */
export function answersFor(questions: string[], given: ScreeningAnswer[]): ScreeningAnswer[] | null {
  const answers = questions.map((question) => ({ question, answer: given.find((item) => item.question === question)?.answer ?? "" }));
  return answers.every((item) => item.answer) ? answers : null;
}
