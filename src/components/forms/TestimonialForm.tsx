"use client";

import { AdminForm } from "@/components/admin/AdminForm";
import { EditorLayout } from "@/components/admin/EditorLayout";
import { FormSection } from "@/components/admin/FormSection";
import { SelectField, SwitchField, TextareaField, TextField } from "@/components/admin/fields";
import { ImageField } from "@/components/admin/json-fields";
import { toSelectOptions } from "@/lib/form-fields";
import type { TestimonialFormProps } from "@/types/forms";

export function TestimonialForm({ action, initial, caseStudies }: TestimonialFormProps) {
  return (
    <AdminForm action={action} submitLabel={initial ? "Save changes" : "Add testimonial"}>
      <EditorLayout
        main={
          <FormSection title="Testimonial">
            <TextareaField name="quote" label="Quote" required rows={5} maxLength={600} defaultValue={initial?.quote} />
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField name="authorName" label="Author name" required defaultValue={initial?.authorName} maxLength={80} />
              <TextField name="authorRole" label="Author role" defaultValue={initial?.authorRole} maxLength={80} />
            </div>
            <TextField name="company" label="Company" defaultValue={initial?.company} maxLength={80} />
            <SelectField
              name="caseStudyId"
              label="Linked case study"
              options={toSelectOptions(caseStudies)}
              emptyLabel="None"
              defaultValue={initial?.caseStudyId}
              hint="Also shown on that case study's page."
            />
          </FormSection>
        }
        aside={
          <>
            <FormSection title="Visibility">
              <SwitchField name="isPublished" label="Published" defaultChecked={initial?.isPublished ?? true} />
            </FormSection>
            <FormSection title="Avatar">
              <ImageField name="avatar" label="Avatar" defaultValue={initial?.avatar ?? null} />
            </FormSection>
          </>
        }
      />
    </AdminForm>
  );
}
