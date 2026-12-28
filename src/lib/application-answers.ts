import type { ScreeningAnswer } from "@/types/models/hiring";

/** The form field a role's question is answered in. */
export const answerField = (index: number) => `answer-${index}`;

/** The form's answers, each with the question it was asked as. */
export const readAnswers = (questions: string[], form: FormData): ScreeningAnswer[] =>
  questions.map((question, index) => ({ question, answer: String(form.get(answerField(index)) ?? "").trim() }));
