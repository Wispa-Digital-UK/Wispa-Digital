"use client";

import { AdminForm } from "@/components/admin/AdminForm";
import { EditorLayout } from "@/components/admin/EditorLayout";
import { FormSection } from "@/components/admin/FormSection";
import { SwitchField, TextareaField, TextField } from "@/components/admin/fields";
import { ImageField } from "@/components/admin/json-fields";
import type { EntityFormProps } from "@/types/forms";
import type { TeamMember } from "@/types/models/content";

export function TeamMemberForm({ action, initial }: EntityFormProps<TeamMember>) {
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
