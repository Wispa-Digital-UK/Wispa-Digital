"use client";

import { AdminForm } from "@/components/admin/AdminForm";
import { EditorLayout, FormSection } from "@/components/admin/FormSection";
import { SelectField, SwitchField, TextareaField, TextField } from "@/components/admin/fields";
import { ImageField } from "@/components/admin/json-fields";
import { technologyCategories } from "@/config/options";
import type { TeamMember, Technology, Testimonial } from "@/models/content";
import type { FormAction } from "@/types/actions";

export function TeamMemberForm({ action, initial }: { action: FormAction; initial?: TeamMember }) {
  return (
    <AdminForm action={action} submitLabel={initial ? "Save changes" : "Add team member"}>
      <EditorLayout
        main={
          <FormSection title="Profile">
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField name="name" label="Name" required defaultValue={initial?.name} maxLength={80} />
              <TextField name="role" label="Role" required defaultValue={initial?.role} maxLength={80} />
            </div>
            <TextareaField name="bio" label="Short bio" rows={4} maxLength={1000} defaultValue={initial?.bio} />
            <TextField name="linkedinUrl" label="LinkedIn URL" type="url" defaultValue={initial?.linkedinUrl} placeholder="https://www.linkedin.com/in/…" />
          </FormSection>
        }
        aside={
          <>
            <FormSection title="Visibility">
              <SwitchField name="isPublished" label="Show on About page" defaultChecked={initial?.isPublished ?? true} />
            </FormSection>
            <FormSection title="Photo">
              <ImageField name="photo" label="Photo" defaultValue={initial?.photo ?? null} hint="Square, at least 600 × 600." />
            </FormSection>
          </>
        }
      />
    </AdminForm>
  );
}

export function TestimonialForm({
  action,
  initial,
  caseStudies,
}: {
  action: FormAction;
  initial?: Testimonial;
  caseStudies: Array<{ id: string; label: string }>;
}) {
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
              options={caseStudies.map((c) => ({ value: c.id, label: c.label }))}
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

export function TechnologyForm({ action, initial }: { action: FormAction; initial?: Technology }) {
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
