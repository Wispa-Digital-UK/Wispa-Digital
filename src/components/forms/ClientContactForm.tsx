"use client";

import { AdminForm } from "@/components/admin/AdminForm";
import { SwitchField, TextField } from "@/components/admin/fields";
import { addClientContactAction } from "@/app/admin/(shell)/clients/actions";
import type { ClientContactFormProps } from "@/types/forms";

/** Adds a person at the client, from its page. */
export function ClientContactForm({ clientId }: ClientContactFormProps) {
  return (
    <AdminForm action={addClientContactAction.bind(null, clientId)} submitLabel="Add contact" layout="inline" resetOnSuccess>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="name" label="Name" required maxLength={160} autoComplete="off" />
        <TextField name="role" label="Role" maxLength={120} placeholder="e.g. Marketing lead" autoComplete="off" />
        <TextField name="email" label="Email" type="email" maxLength={200} autoComplete="off" />
        <TextField name="phone" label="Phone" type="tel" maxLength={40} autoComplete="off" />
      </div>
      <div className="mt-4">
        <SwitchField name="isPrimary" label="Main contact" description="Proposals and invoices go to them when the client has no billing email." />
      </div>
    </AdminForm>
  );
}
