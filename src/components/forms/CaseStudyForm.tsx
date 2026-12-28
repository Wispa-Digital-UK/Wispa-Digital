"use client";

import { AdminForm } from "@/components/admin/AdminForm";
import { EditorLayout } from "@/components/admin/EditorLayout";
import { FormSection } from "@/components/admin/FormSection";
import { RichTextField } from "@/components/admin/RichTextField";
import { SelectField, SlugField, SwitchField, TextareaField, TextField } from "@/components/admin/fields";
import { CaseSectionsField, GalleryField, ImageField, ObjectListField, TagsField, VideoField } from "@/components/admin/json-fields";
import { SeoFields } from "@/components/forms/SeoFields";
import { standardChapters, standardDeliverables } from "@/config/case-template";
import { caseVisuals } from "@/config/options";
import { emptyDoc } from "@/lib/rich-text";
import type { EntityFormProps } from "@/types/forms";
import type { CaseStudy } from "@/types/models/content";

export function CaseStudyForm({ action, initial }: EntityFormProps<CaseStudy>) {
  return (
    <AdminForm action={action} submitLabel={initial ? "Save changes" : "Create case study"}>
      <EditorLayout
        main={
          <>
            <FormSection title="Overview">
              <TextField name="title" label="Title" required defaultValue={initial?.title} maxLength={160} />
              <SlugField defaultValue={initial?.slug} prefix="/case-studies/" />
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField name="clientName" label="Client name" required defaultValue={initial?.clientName} maxLength={120} />
                <TextField name="year" label="Year" type="number" defaultValue={initial?.year} />
              </div>
              <TextField
                name="engagement"
                label="Engagement"
                defaultValue={initial?.engagement}
                maxLength={60}
                placeholder="Ongoing partnership"
                hint="The kind of work, shown beside the client name on cards."
              />
              <TextareaField name="summary" label="Summary" required rows={3} maxLength={400} defaultValue={initial?.summary} hint="Shown on cards and as the lead under the case study's headline." />
              <TextField name="projectUrl" label="Live project URL" type="url" defaultValue={initial?.projectUrl} placeholder="https://" />
            </FormSection>
            <FormSection title="Page hero" description="The film, figure caption and facts under the headline.">
              <VideoField
                name="heroVideo"
                label="Hero film"
                defaultValue={initial?.heroVideo ?? null}
                hint="Plays muted on a loop, with a pause button. Without one, the cover image (or the animated visual) is shown."
              />
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField name="heroFigure" label="Figure label" defaultValue={initial?.heroFigure} maxLength={60} placeholder="Fig. 01 — Homepage" />
                <TextField
                  name="ctaLabel"
                  label="Call to action"
                  defaultValue={initial?.ctaLabel}
                  maxLength={40}
                  placeholder="Start a project"
                  hint="The button in the hero and under “What we made”."
                />
              </div>
              <TextareaField name="heroCaption" label="Figure caption" rows={2} maxLength={300} defaultValue={initial?.heroCaption} />
              <ObjectListField
                name="facts"
                label="Facts"
                hint="Listed between the client and departments, e.g. “Sector” / “Commercial fit-out, UK”."
                max={6}
                addLabel="Add fact"
                columns={[
                  { key: "label", label: "Label", placeholder: "Sector", width: "w-36" },
                  { key: "value", label: "Value", placeholder: "Commercial fit-out, UK" },
                ]}
                defaultValue={initial?.facts.map((fact) => ({ label: fact.label, value: fact.value })) ?? []}
              />
            </FormSection>
            <FormSection title="Chapters" description="The numbered bands of the page. They alternate light and dark on their own.">
              <CaseSectionsField name="sections" label="Chapters" defaultValue={initial?.sections ?? standardChapters} />
            </FormSection>
            <FormSection title="What we made">
              <TagsField
                name="scope"
                label="Deliverables"
                defaultValue={initial?.scope ?? standardDeliverables}
                placeholder="e.g. Design system, then Enter"
                hint="Up to 8 short items, listed in order under “What we made”."
              />
            </FormSection>
            <FormSection title="Story" description="Optional. Filled-in parts show as their own chapter before the ones above.">
              <RichTextField name="challenge" label="Challenge" defaultValue={initial?.challenge ?? emptyDoc()} minHeight="sm" />
              <RichTextField name="solution" label="Solution" defaultValue={initial?.solution ?? emptyDoc()} />
              <RichTextField name="results" label="Results" defaultValue={initial?.results ?? emptyDoc()} minHeight="sm" />
            </FormSection>
            <FormSection title="Results in numbers">
              <ObjectListField
                name="metrics"
                label="Metrics"
                hint="Up to 6, e.g. “+38%” / “Conversion rate”."
                max={6}
                addLabel="Add metric"
                columns={[
                  { key: "value", label: "Value", placeholder: "+38%", width: "w-32" },
                  { key: "label", label: "Label", placeholder: "Conversion rate" },
                ]}
                defaultValue={initial?.metrics.map((m) => ({ value: m.value, label: m.label })) ?? []}
              />
            </FormSection>
            <FormSection title="Gallery">
              <GalleryField name="gallery" label="Images" defaultValue={initial?.gallery ?? []} hint="Shown in order on the case study page." />
            </FormSection>
          </>
        }
        aside={
          <>
            <FormSection title="Publishing">
              <SwitchField name="isPublished" label="Published" description="Visible on the website." defaultChecked={initial?.isPublished ?? false} />
              <SwitchField name="isFeatured" label="Featured" description="Show on the home page." defaultChecked={initial?.isFeatured ?? false} />
              <TagsField name="tags" label="Tags" defaultValue={initial?.tags ?? []} hint="Department names (Design, Development, Content, SEO, AI) place it under that filter and on that service page." />
            </FormSection>
            <FormSection title="Cover image">
              <ImageField name="cover" label="Cover" defaultValue={initial?.cover ?? null} hint="Used on cards and as the hero image." />
              <SelectField
                name="art"
                label="Animated visual"
                options={caseVisuals}
                emptyLabel="None, use the cover image"
                defaultValue={initial?.art ?? ""}
                hint="Shown on cards in place of the cover image."
              />
            </FormSection>
            <SeoFields seoTitle={initial?.seoTitle} seoDescription={initial?.seoDescription} />
          </>
        }
      />
    </AdminForm>
  );
}
