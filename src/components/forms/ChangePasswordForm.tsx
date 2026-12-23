"use client";

import { useState } from "react";
import { AdminForm } from "@/components/admin/AdminForm";
import { TextField } from "@/components/admin/fields";
import type { ActionFormProps } from "@/types/forms";
import { PasswordStrengthMeter } from "./PasswordStrengthMeter";

/** Current password, a new one with a strength hint as it's typed, and the new one again. */
export function ChangePasswordForm({ action }: ActionFormProps) {
  const [password, setPassword] = useState("");
  return (
    <AdminForm action={action} submitLabel="Change password" layout="inline" resetOnSuccess onSuccess={() => setPassword("")}>
      <div
        className="max-w-md space-y-5"
        onInput={(event) => {
          const field = event.target as HTMLInputElement;
          if (field.name === "newPassword") setPassword(field.value);
        }}
      >
        <TextField name="currentPassword" label="Current password" type="password" required autoComplete="current-password" />
        <TextField name="newPassword" label="New password" type="password" required autoComplete="new-password" hint={<PasswordStrengthMeter value={password} />} />
        <TextField name="confirmPassword" label="Confirm new password" type="password" required autoComplete="new-password" />
      </div>
    </AdminForm>
  );
}
