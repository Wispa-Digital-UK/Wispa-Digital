import type { ScreeningAnswer } from "@/types/models/hiring";

/**
 * The answers to the questions a job asks now, in its order and wording. Null when one is missing: left empty, or
 * the job's questions changed while the form was open.
 */
export function answersFor(questions: string[], given: ScreeningAnswer[]): ScreeningAnswer[] | null {
  const answers = questions.map((question) => ({ question, answer: given.find((item) => item.question === question)?.answer ?? "" }));
  return answers.every((item) => item.answer) ? answers : null;
}
