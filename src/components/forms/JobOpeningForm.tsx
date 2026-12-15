"use client";

import { AdminForm } from "@/components/admin/AdminForm";
import { EditorLayout } from "@/components/admin/EditorLayout";
import { FormSection } from "@/components/admin/FormSection";
import { RichTextField } from "@/components/admin/RichTextField";
import { SelectField, SlugField, SwitchField, TextareaField, TextField } from "@/components/admin/fields";
import { jobLists } from "@/config/careers";
import { employmentTypes, workModes } from "@/config/options";
import { emptyDoc } from "@/lib/rich-text";
import type { EntityFormProps } from "@/types/forms";
import type { JobOpening } from "@/types/models/content";

export function JobOpeningForm({ action, initial }: EntityFormProps<JobOpening>) {
  return (
    <AdminForm action={action} submitLabel={initial ? "Save changes" : "Create job opening"}>
      <EditorLayout
        main={
          <>
            <FormSection title="Role">
              <TextField name="title" label="Job title" required defaultValue={initial?.title} maxLength={120} />
              <SlugField defaultValue={initial?.slug} prefix="/careers/" />
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField name="department" label="Department" required defaultValue={initial?.department} maxLength={60} />
                <TextField name="location" label="Location" required defaultValue={initial?.location} maxLength={80} />
                <SelectField name="employmentType" label="Employment type" options={employmentTypes} defaultValue={initial?.employmentType ?? "full-time"} />
                <SelectField name="workMode" label="Work mode" options={workModes} defaultValue={initial?.workMode ?? "remote"} />
              </div>
              <TextField name="salaryRange" label="Salary range" defaultValue={initial?.salaryRange} maxLength={80} placeholder="e.g. £55k–£70k" />
              <TextareaField name="summary" label="Summary" required rows={3} maxLength={300} defaultValue={initial?.summary} hint="Shown on the job's card and under its title." />
            </FormSection>
            <FormSection title="About the role" description="The opening paragraphs of the job's page. Leave empty to show the summary.">
              <RichTextField name="body" label="Full description" defaultValue={initial?.body ?? emptyDoc()} minHeight="lg" />
            </FormSection>
            <FormSection title="Lists" description="Each shows as a checklist on the job's page, one item per line, up to 20. Empty lists are hidden.">
              {jobLists.map((list) => (
                <TextareaField key={list.key} name={list.key} label={list.title} rows={5} defaultValue={initial?.[list.key].join("\n")} hint={list.hint} />
              ))}
            </FormSection>
          </>
        }
        aside={
          <FormSection title="Publishing">
            <SwitchField name="isOpen" label="Accepting applications" description="Shown on the Careers page." defaultChecked={initial?.isOpen ?? false} />
            <TextField name="closesAt" label="Closing date" type="date" defaultValue={initial?.closesAt} hint="Optional. The role hides itself after this date." />
          </FormSection>
        }
      />
    </AdminForm>
  );
}
