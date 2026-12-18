"use client";

import { useState } from "react";
import { AdminForm } from "@/components/admin/AdminForm";
import { TextField } from "@/components/admin/fields";
import { InviteLink } from "@/components/admin/users/InviteLink";
import type { FormAction } from "@/types/actions";
import type { PortalInviteFormProps } from "@/types/forms";
import type { InviteResult } from "@/types/services";

/** Gives one of the client's people portal access. They set their own password from the link, so nobody else knows it. */
export function PortalInviteForm({ action, defaultName, defaultEmail }: PortalInviteFormProps) {
  const [invite, setInvite] = useState<InviteResult | null>(null);

  const send: FormAction<InviteResult> = async (prev, formData) => {
    const result = await action(prev, formData);
    setInvite(result.ok ? (result.data ?? null) : null);
    return result;
  };

  return (
    <div className="grid gap-4">
      <AdminForm action={send} submitLabel="Send invite" layout="inline" resetOnSuccess>
        <div className="grid gap-4">
          <TextField name="name" label="Name" required maxLength={80} autoComplete="off" defaultValue={defaultName} />
          <TextField name="email" label="Email" type="email" required autoComplete="off" defaultValue={defaultEmail} hint="Their login. The invite goes here." />
        </div>
      </AdminForm>
      {invite ? <InviteLink invite={invite} /> : null}
    </div>
  );
}
