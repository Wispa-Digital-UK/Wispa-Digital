import type { ScreeningAnswersProps } from "@/types/hiring";

/** What an applicant answered to the job's own questions, in the wording they were asked. */
export function ScreeningAnswers({ answers }: ScreeningAnswersProps) {
  return (
    <dl className="grid gap-4">
      {answers.map((item) => (
        <div key={item.question}>
          <dt className="text-[13px] font-medium text-ink-600">{item.question}</dt>
          <dd className="mt-1 text-[14.5px] leading-6 whitespace-pre-wrap text-ink-900">{item.answer}</dd>
        </div>
      ))}
    </dl>
  );
}
