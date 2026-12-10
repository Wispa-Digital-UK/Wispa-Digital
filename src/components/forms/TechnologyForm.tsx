"use client";

import { AdminForm } from "@/components/admin/AdminForm";
import { EditorLayout } from "@/components/admin/EditorLayout";
import { FormSection } from "@/components/admin/FormSection";
import { SelectField, SwitchField, TextareaField, TextField } from "@/components/admin/fields";
import { ImageField } from "@/components/admin/json-fields";
import { technologyCategories } from "@/config/options";
import type { EntityFormProps } from "@/types/forms";
import type { Technology } from "@/types/models/content";

export function TechnologyForm({ action, initial }: EntityFormProps<Technology>) {
  return (
    <AdminForm action={action} submitLabel={initial ? "Save changes" : "Add technology"}>
      <EditorLayout
        main={
          <FormSection title="Technology">
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField name="name" label="Name" required defaultValue={initial?.name} maxLength={60} />
              <SelectField name="category" label="Category" required options={technologyCategories} defaultValue={initial?.category ?? "frontend"} />
            </div>
            <TextareaField name="description" label="Short description" rows={2} maxLength={200} defaultValue={initial?.description} hint="Optional. Shown on the Technologies page." />
          </FormSection>
        }
        aside={
          <>
            <FormSection title="Visibility">
              <SwitchField name="isPublished" label="Published" defaultChecked={initial?.isPublished ?? true} />
            </FormSection>
            <FormSection title="Logo">
              <ImageField name="logo" label="Logo" defaultValue={initial?.logo ?? null} hint="SVG or transparent PNG." />
            </FormSection>
          </>
        }
      />
    </AdminForm>
  );
}
