"use client";

import { AdminForm } from "@/components/admin/AdminForm";
import { EditorLayout, FormSection } from "@/components/admin/FormSection";
import { SelectField, SlugField, SwitchField, TextareaField, TextField } from "@/components/admin/fields";
import { RichTextField } from "@/components/admin/RichTextEditor";
import { employmentTypes, workModes } from "@/config/options";
import { emptyDoc } from "@/lib/rich-text";
import type { JobOpening } from "@/models/content";
import type { FormAction } from "@/types/actions";

export function JobOpeningForm({ action, initial }: { action: FormAction; initial?: JobOpening }) {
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
              <TextareaField name="summary" label="Summary" required rows={3} maxLength={300} defaultValue={initial?.summary} hint="Shown in the open roles list." />
            </FormSection>
            <FormSection title="Description">
              <RichTextField name="body" label="Full description" defaultValue={initial?.body ?? emptyDoc()} minHeight="lg" />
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
