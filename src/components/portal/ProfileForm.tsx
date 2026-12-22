"use client";

import { updatePortalProfileAction } from "@/app/portal/(app)/profile/actions";
import { AdminForm } from "@/components/admin/AdminForm";
import { TextField } from "@/components/admin/fields";
import type { ProfileFormProps } from "@/types/portal";

/** The client's own name, phone and job title. */
export function ProfileForm({ name, phone, jobTitle }: ProfileFormProps) {
  return (
    <AdminForm action={updatePortalProfileAction} layout="inline" submitLabel="Save profile">
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField name="name" label="Name" defaultValue={name} required maxLength={80} autoComplete="name" />
        <TextField name="jobTitle" label="Job title" defaultValue={jobTitle} maxLength={80} autoComplete="organization-title" />
        <TextField name="phone" label="Phone" type="tel" defaultValue={phone} maxLength={40} autoComplete="tel" />
      </div>
    </AdminForm>
  );
}
