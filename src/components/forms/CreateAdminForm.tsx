"use client";

import { AdminForm } from "@/components/admin/AdminForm";
import { SelectField, TextField } from "@/components/admin/fields";
import { roleLabels, roleSummaries } from "@/lib/permissions";
import { ADMIN_ROLES } from "@/types/auth";
import type { ActionFormProps } from "@/types/forms";

const roleOptions = ADMIN_ROLES.map((role) => ({ value: role, label: `${roleLabels[role]}: ${roleSummaries[role]}` }));

export function CreateAdminForm({ action }: ActionFormProps) {
  return (
    <AdminForm action={action} submitLabel="Create admin" layout="inline" resetOnSuccess>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField name="name" label="Name" required maxLength={80} autoComplete="off" />
        <TextField name="email" label="Email" type="email" required autoComplete="off" />
        <TextField name="password" label="Temporary password" type="password" required autoComplete="new-password" hint="At least 10 characters. They can change it under Account." />
        <SelectField name="role" label="Role" options={roleOptions} defaultValue="editor" />
      </div>
    </AdminForm>
  );
}
