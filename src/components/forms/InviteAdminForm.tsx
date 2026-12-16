"use client";

import { useState } from "react";
import { AdminForm } from "@/components/admin/AdminForm";
import { SelectField, TextField } from "@/components/admin/fields";
import { InviteLink } from "@/components/admin/users/InviteLink";
import { roleLabels, roleSummaries } from "@/config/permissions";
import { ADMIN_ROLES } from "@/types/auth";
import type { FormAction } from "@/types/actions";
import type { InviteAdminFormProps } from "@/types/forms";
import type { InviteResult } from "@/types/services";

const roleOptions = ADMIN_ROLES.map((role) => ({ value: role, label: `${roleLabels[role]}: ${roleSummaries[role]}` }));

/** Invites someone by email. They set their own password from the link, so nobody else ever knows it. */
export function InviteAdminForm({ action }: InviteAdminFormProps) {
  const [invite, setInvite] = useState<InviteResult | null>(null);

  const send: FormAction<InviteResult> = async (prev, formData) => {
    const result = await action(prev, formData);
    setInvite(result.ok ? (result.data ?? null) : null);
    return result;
  };

  return (
    <div className="grid gap-5">
      <AdminForm action={send} submitLabel="Send invite" layout="inline" resetOnSuccess>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField name="name" label="Name" required maxLength={80} autoComplete="off" />
          <TextField name="email" label="Email" type="email" required autoComplete="off" />
          <SelectField name="role" label="Role" options={roleOptions} defaultValue="editor" className="sm:col-span-2" />
        </div>
      </AdminForm>
      {invite ? <InviteLink invite={invite} /> : null}
    </div>
  );
}
