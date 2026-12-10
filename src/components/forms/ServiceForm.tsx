"use client";

import { AdminForm } from "@/components/admin/AdminForm";
import { EditorLayout } from "@/components/admin/EditorLayout";
import { FormSection } from "@/components/admin/FormSection";
import { RichTextField } from "@/components/admin/RichTextField";
import { SelectField, SlugField, SwitchField, TextareaField, TextField } from "@/components/admin/fields";
import { ImageField, TagsField } from "@/components/admin/json-fields";
import { SeoFields } from "@/components/forms/SeoFields";
import { serviceIcons } from "@/config/options";
import { emptyDoc } from "@/lib/rich-text";
import type { EntityFormProps } from "@/types/forms";
import type { Service } from "@/types/models/content";

export function ServiceForm({ action, initial }: EntityFormProps<Service>) {
  return (
    <AdminForm action={action} submitLabel={initial ? "Save changes" : "Create service"}>
      <EditorLayout
        main={
          <>
            <FormSection title="Details">
              <TextField name="title" label="Title" required defaultValue={initial?.title} maxLength={120} />
              <SlugField defaultValue={initial?.slug} prefix="/services/" />
              <TextareaField
                name="shortDescription"
                label="Short description"
                required
                rows={3}
                maxLength={300}
                defaultValue={initial?.shortDescription}
                hint="Shown on cards and the services list."
              />
              <TagsField
                name="deliverables"
                label="Deliverables"
                defaultValue={initial?.deliverables ?? []}
                hint="What clients get. Press Enter after each one."
              />
            </FormSection>
            <FormSection title="Page content">
              <RichTextField name="body" label="Body" defaultValue={initial?.body ?? emptyDoc()} minHeight="lg" />
            </FormSection>
          </>
        }
        aside={
          <>
            <FormSection title="Publishing">
              <SwitchField name="isPublished" label="Published" description="Visible on the website." defaultChecked={initial?.isPublished ?? false} />
              <SelectField name="icon" label="Icon" options={serviceIcons} defaultValue={initial?.icon ?? "sparkles"} />
            </FormSection>
            <FormSection title="Cover image">
              <ImageField name="cover" label="Cover" defaultValue={initial?.cover ?? null} hint="Optional. Used on the detail page and social cards." />
            </FormSection>
            <SeoFields seoTitle={initial?.seoTitle} seoDescription={initial?.seoDescription} />
          </>
        }
      />
    </AdminForm>
  );
}
