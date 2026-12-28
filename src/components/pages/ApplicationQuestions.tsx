import { MAX_ANSWER_LENGTH } from "@/config/screening";
import { answerField } from "@/lib/application-answers";
import { cn } from "@/lib/utils";
import type { ApplicationQuestionsProps } from "@/types/sections";
import ContactField from "./ContactField";
import { caption, compactControl, control } from "./contactFormClasses";

/** The questions a role asks its applicants, each with a required answer. */
export default function ApplicationQuestions({ questions, compact }: ApplicationQuestionsProps) {
  return (
    <fieldset className={cn("grid min-w-0", compact ? "gap-5" : "gap-5.5")}>
      <legend className={cn(caption, "mb-4")}>About this role</legend>
      {questions.map((question, i) => (
        <ContactField
          key={question}
          label={
            <span className="text-[15px] leading-[1.5] font-medium tracking-normal text-fg normal-case">
              {question}
              <span className="ml-1 text-accent" aria-hidden="true">
                *
              </span>
            </span>
          }
        >
          <textarea className={compact ? compactControl : control} name={answerField(i)} required rows={compact ? 2 : 3} maxLength={MAX_ANSWER_LENGTH} />
        </ContactField>
      ))}
    </fieldset>
  );
}
