"use client";

import { ListPlus } from "lucide-react";
import { FormSection } from "@/components/admin/FormSection";
import { TextareaField, TextField } from "@/components/admin/fields";
import { Button } from "@/components/ui/Button";
import { MAX_SCREENING_QUESTIONS } from "@/config/screening";
import type { ScreeningCriteriaFieldsProps } from "@/types/hiring";

const lines = (items: string[] | undefined) => items?.join("\n");

/** Copies a Role details list into a criteria field that is still empty, so nothing HR has typed is lost. */
function copyList(form: HTMLFormElement, from: string, to: string) {
  const source = form.elements.namedItem(from);
  const target = form.elements.namedItem(to);
  if (source instanceof HTMLTextAreaElement && target instanceof HTMLTextAreaElement && !target.value.trim()) target.value = source.value;
}

/** What CVs for this job are compared with, and the questions its applicants answer. */
export function ScreeningCriteriaFields({ criteria, questions }: ScreeningCriteriaFieldsProps) {
  return (
    <>
      <FormSection title="CV screening criteria" description="What each CV is compared with. Only your team sees these. One per line; short, specific items work best.">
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
          <ListPlus aria-hidden="true" /> Fill empty lists from Role details
        </Button>
        <div className="grid gap-5 lg:grid-cols-2">
          <TextareaField
            name="requiredSkills"
            label="Required skills and technologies"
            rows={6}
            defaultValue={lines(criteria.requiredSkills)}
            hint="Must-haves, e.g. Shopify Liquid"
          />
          <TextareaField
            name="preferredSkills"
            label="Preferred skills and technologies"
            rows={6}
            defaultValue={lines(criteria.preferredSkills)}
            hint="Helpful, not essential, e.g. Hydrogen"
          />
          <TextareaField
            name="certifications"
            label="Required certifications"
            rows={3}
            defaultValue={lines(criteria.certifications)}
            hint="Only if the job truly needs them."
          />
          <TextareaField
            name="qualifications"
            label="Preferred qualifications"
            rows={3}
            defaultValue={lines(criteria.qualifications)}
            hint="e.g. Degree in computer science, or equal experience"
          />
          <TextareaField
            name="portfolioCriteria"
            label="Portfolio and project experience"
            rows={3}
            defaultValue={lines(criteria.portfolio)}
            hint="e.g. Has built and launched Shopify stores"
          />
          <TextField
            name="minExperienceYears"
            label="Minimum relevant experience (years)"
            type="number"
            inputMode="numeric"
            defaultValue={criteria.minExperienceYears}
            hint="Leave empty if it doesn’t matter."
          />
        </div>
        <p className="text-[13px] leading-5 text-ink-500">
          Leave out anything about age, gender, race, religion, nationality, disability, family or looks. They can’t be part of a hiring decision.
        </p>
      </FormSection>

      <FormSection title="Application questions" description="Asked on this job’s application form, on the site. Applicants have to answer each one.">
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
