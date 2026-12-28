"use client";

import { ListPlus } from "lucide-react";
import { FormSection } from "@/components/admin/FormSection";
import { SwitchField, TextareaField, TextField } from "@/components/admin/fields";
import { ScreeningWeights } from "@/components/admin/hiring/ScreeningWeights";
import { MoreOptions } from "@/components/admin/MoreOptions";
import { Button } from "@/components/ui/Button";
import { MAX_SCREENING_QUESTIONS } from "@/config/screening";
import type { JobScreeningFieldsProps } from "@/types/hiring";

const EXTRA_FIELDS = ["certifications", "qualifications", "portfolioCriteria", "recommendedScore", "screeningWeights"];

const lines = (items: string[] | undefined) => items?.join("\n");

/** Copies a Role details list into a criteria field that is still empty, so nothing HR has typed is lost. */
function copyList(form: HTMLFormElement, from: string, to: string) {
  const source = form.elements.namedItem(from);
  const target = form.elements.namedItem(to);
  if (source instanceof HTMLTextAreaElement && target instanceof HTMLTextAreaElement && !target.value.trim()) {
    target.value = source.value;
    target.rows = Math.max(target.rows, source.value.split("\n").length);
  }
}

/**
 * CV screening for a job in three answers: on or off, the skills it needs, and how many years. Everything else has a
 * sensible start and is folded away. The questions its applicants answer follow.
 */
export function JobScreeningFields({ screening, questions }: JobScreeningFieldsProps) {
  const { criteria } = screening;
  return (
    <>
      <FormSection title="CV screening" description="List the skills, switch it on, and each new CV gets a score out of 100. The best are in Filtered Candidates.">
        <SwitchField
          name="screeningEnabled"
          label="Screen CVs for this job"
          description="It only sorts CVs. Nobody is rejected: your team decides."
          defaultChecked={screening.enabled}
        />
        <div className="grid gap-5 lg:grid-cols-2">
          <TextareaField
            name="requiredSkills"
            label="Must-have skills"
            rows={5}
            grow
            defaultValue={lines(criteria.requiredSkills)}
            placeholder={"Shopify Liquid\nJavaScript\nReact"}
            hint="One per line, in a word or two."
          />
          <TextareaField
            name="preferredSkills"
            label="Nice-to-have skills"
            rows={5}
            grow
            defaultValue={lines(criteria.preferredSkills)}
            placeholder={"Hydrogen\nGraphQL"}
            hint="Optional. One per line."
          />
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <TextField
            name="minExperienceYears"
            label="Minimum experience (years)"
            type="number"
            inputMode="numeric"
            defaultValue={criteria.minExperienceYears}
            hint="Leave empty if it doesn’t matter."
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={(event) => {
              const form = event.currentTarget.form;
              if (!form) return;
              copyList(form, "requirements", "requiredSkills");
              copyList(form, "niceToHave", "preferredSkills");
            }}
          >
            <ListPlus aria-hidden="true" /> Copy skills from Role details
          </Button>
        </div>
        <MoreOptions
          label="More options"
          hint="(you can skip these)"
          fields={EXTRA_FIELDS}
          open={criteria.certifications.length + criteria.qualifications.length + criteria.portfolio.length > 0}
          className="space-y-5"
        >
          <div className="grid gap-5 lg:grid-cols-3">
            <TextareaField name="certifications" label="Certifications" rows={3} grow defaultValue={lines(criteria.certifications)} hint="e.g. Google Ads certified" />
            <TextareaField name="qualifications" label="Qualifications" rows={3} grow defaultValue={lines(criteria.qualifications)} hint="e.g. Degree in computer science" />
            <TextareaField name="portfolioCriteria" label="Portfolio and projects" rows={3} grow defaultValue={lines(criteria.portfolio)} hint="e.g. Shopify store, GitHub" />
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <TextField
              name="recommendedScore"
              label="Recommend from (score out of 100)"
              type="number"
              inputMode="numeric"
              defaultValue={screening.recommendedScore}
              hint="Everyone below it is still under All screened."
            />
            <ScreeningWeights initial={screening.weights} />
          </div>
        </MoreOptions>
        <p className="text-[13px] leading-5 text-ink-500">
          Leave out anything about age, gender, race, religion, nationality, disability, family or looks. They can’t be part of a hiring decision.
        </p>
      </FormSection>

      <FormSection title="Application questions" description="Optional. Asked on this job’s application form, on the site. Applicants have to answer each one.">
        <TextareaField
          name="screeningQuestions"
          label="Questions"
          rows={4}
          defaultValue={lines(questions)}
          hint={`One per line, up to ${MAX_SCREENING_QUESTIONS}, e.g. How many Shopify stores have you launched?`}
        />
      </FormSection>
    </>
  );
}
