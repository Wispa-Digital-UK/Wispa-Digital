"use client";

import { AdminForm } from "@/components/admin/AdminForm";
import { EditorLayout } from "@/components/admin/EditorLayout";
import { FormSection } from "@/components/admin/FormSection";
import { SelectField, SlugField, SwitchField, TextareaField, TextField } from "@/components/admin/fields";
import { ImageField, ObjectListField, TagsField } from "@/components/admin/json-fields";
import { SeoFields } from "@/components/forms/SeoFields";
import { serviceIcons } from "@/config/options";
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
                hint="One line, shown on cards, the menu and above the list of what's included."
              />
            </FormSection>
            <FormSection title="Page content">
              <TextField
                name="headline"
                label="Headline"
                required
                defaultValue={initial?.headline}
                maxLength={160}
                hint="The big heading at the top of the page. Wrap words in *asterisks* to colour them."
              />
              <TextareaField name="intro" label="Intro" required rows={3} maxLength={400} defaultValue={initial?.intro} hint="The paragraph under the headline." />
              <ObjectListField
                name="items"
                label="What's included"
                columns={[
                  { key: "title", label: "Title", width: "w-56 shrink-0" },
                  { key: "text", label: "Description" },
                ]}
                defaultValue={initial?.items.map((item) => ({ title: item.title, text: item.text })) ?? []}
                addLabel="Add item"
              />
              <TagsField
                name="related"
                label="Planned together"
                defaultValue={initial?.related ?? []}
                hint="Slugs of related services, e.g. content. Press Enter after each one."
              />
            </FormSection>
          </>
        }
        aside={
          <>
            <FormSection title="Publishing">
              <SwitchField name="isPublished" label="Published" description="Visible on the website." defaultChecked={initial?.isPublished ?? false} />
              <SwitchField
                name="isSpeciality"
                label="Speciality"
                description="Labelled as our speciality instead of a department."
                defaultChecked={initial?.isSpeciality ?? false}
              />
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
