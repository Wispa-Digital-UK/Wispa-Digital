"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { SchemaInput } from "@/components/admin/seo/schema/SchemaInput";
import { Button } from "@/components/ui/Button";
import { useFieldError } from "@/hooks/useFieldError";
import type { SchemaFieldsProps } from "@/types/admin";
import type { FaqItem, FaqPageFields } from "@/types/models/seo";

const MAX_QUESTIONS = 30;

/** Questions and answers. Use only ones that are also visible on the page they're attached to. */
export function FaqSchemaFields({ value, onChange, path }: SchemaFieldsProps<FaqPageFields>) {
  const listError = useFieldError(`${path}.questions`);
  const { questions } = value;
  const setQuestions = (next: FaqItem[]) => onChange({ ...value, questions: next });
  const update = (index: number, item: FaqItem) => setQuestions(questions.map((current, i) => (i === index ? item : current)));
  const move = (index: number, by: -1 | 1) => {
    const next = [...questions];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    setQuestions(next);
  };

  return (
    <div className="grid gap-4">
      <ol className="grid gap-4">
        {questions.map((item, index) => (
          <li key={index} className="grid gap-3 rounded-2xl border border-line bg-paper/50 p-4">
            <div className="flex items-center gap-1">
              <span className="mr-auto text-xs font-semibold text-ink-500">Question {index + 1}</span>
              <Button size="sm" variant="ghost" aria-label={`Move question ${index + 1} up`} disabled={index === 0} onClick={() => move(index, -1)}>
                <ArrowUp aria-hidden="true" />
              </Button>
              <Button size="sm" variant="ghost" aria-label={`Move question ${index + 1} down`} disabled={index === questions.length - 1} onClick={() => move(index, 1)}>
                <ArrowDown aria-hidden="true" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-danger-600 hover:bg-danger-50 hover:text-danger-700"
                aria-label={`Remove question ${index + 1}`}
                disabled={questions.length === 1}
                onClick={() => setQuestions(questions.filter((_, i) => i !== index))}
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </div>
            <SchemaInput
              path={`${path}.questions.${index}.question`}
              label="Question"
              required
              maxLength={300}
              value={item.question}
              onChange={(question) => update(index, { ...item, question })}
            />
            <SchemaInput
              path={`${path}.questions.${index}.answer`}
              label="Answer"
              required
              rows={3}
              maxLength={2000}
              value={item.answer}
              onChange={(answer) => update(index, { ...item, answer })}
            />
          </li>
        ))}
      </ol>
      {listError ? (
        <p className="text-[13px] text-danger-600" role="alert">
          {listError}
        </p>
      ) : null}
      <div>
        <Button size="sm" variant="secondary" disabled={questions.length >= MAX_QUESTIONS} onClick={() => setQuestions([...questions, { question: "", answer: "" }])}>
          <Plus aria-hidden="true" /> Add question
        </Button>
      </div>
    </div>
  );
}
