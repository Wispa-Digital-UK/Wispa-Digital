"use client";

import { AdminForm } from "@/components/admin/AdminForm";
import { TextField } from "@/components/admin/fields";
import type { ActionFormProps } from "@/types/forms";

export function ChangePasswordForm({ action }: ActionFormProps) {
  return (
    <AdminForm action={action} submitLabel="Change password" layout="inline" resetOnSuccess>
      <div className="max-w-md space-y-5">
        <TextField name="currentPassword" label="Current password" type="password" required autoComplete="current-password" />
        <TextField name="newPassword" label="New password" type="password" required autoComplete="new-password" hint="At least 10 characters." />
        <TextField name="confirmPassword" label="Confirm new password" type="password" required autoComplete="new-password" />
      </div>
    </AdminForm>
  );
}
