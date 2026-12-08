"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AdminForm } from "@/components/admin/AdminForm";
import { SelectField, TextField } from "@/components/admin/fields";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { ADMIN_ROLES, type AdminRole } from "@/types/auth";
import type { ActionResult, FormAction } from "@/types/actions";

const roleOptions = ADMIN_ROLES.map((role) => ({
  value: role,
  label: role === "owner" ? "Owner: everything, including users" : "Editor: content, media and inbox",
}));

export function CreateAdminForm({ action }: { action: FormAction }) {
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

export function RoleSelect({ role, label, action }: { role: AdminRole; label: string; action: (role: string) => Promise<ActionResult> }) {
  const router = useRouter();
  const [value, setValue] = useState(role);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div>
      <Select
        aria-label={label}
        value={value}
        disabled={pending}
        className="w-32"
        onChange={(event) => {
          const next = event.target.value as AdminRole;
          setValue(next);
          startTransition(async () => {
            const result = await action(next);
            if (!result.ok) {
              setValue(role);
              setError(result.message);
            } else {
              setError(null);
              router.refresh();
            }
          });
        }}
      >
        {ADMIN_ROLES.map((r) => (
          <option key={r} value={r}>
            {r === "owner" ? "Owner" : "Editor"}
          </option>
        ))}
      </Select>
      {error ? (
        <p className="mt-1 text-xs text-danger-600" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function ResetPasswordButton({ name, action }: { name: string; action: FormAction }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
        Reset password
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={`Reset password for ${name}`} description="They'll be signed out everywhere and need the new password to sign in.">
        <AdminForm action={action} submitLabel="Set new password" layout="inline" resetOnSuccess>
          <TextField name="password" label="New password" type="password" required autoComplete="new-password" hint="At least 10 characters." />
        </AdminForm>
      </Modal>
    </>
  );
}

export function ChangePasswordForm({ action }: { action: FormAction }) {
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
