"use client";

import { AdminForm } from "@/components/admin/AdminForm";
import { SelectField, SwitchField, TextField } from "@/components/admin/fields";
import { redirectStatuses } from "@/config/options";
import type { RedirectFormProps } from "@/types/admin";

/** An old address and where it now goes. Used to add a redirect and to edit one. */
export function RedirectForm({ action, initial, submitLabel, layout = "bar" }: RedirectFormProps) {
  return (
    <AdminForm action={action} submitLabel={submitLabel} layout={layout} resetOnSuccess={!initial?.sourcePath}>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_200px]">
        <TextField
          name="sourcePath"
          label="Old address"
          required
          maxLength={300}
          defaultValue={initial?.sourcePath}
          placeholder="/old-page"
          hint="A path on this site. Query strings are ignored."
        />
        <TextField
          name="destination"
          label="New address"
          required
          maxLength={500}
          defaultValue={initial?.destination}
          placeholder="/services or https://…"
          hint="A path here, or a full https:// address."
        />
        <SelectField name="statusCode" label="Kind" options={redirectStatuses} defaultValue={String(initial?.statusCode ?? 308)} hint="Permanent for moved pages." />
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_200px]">
        <TextField name="note" label="Note" maxLength={200} defaultValue={initial?.note} placeholder="Why it moved (only shown here)" className="md:col-span-2" />
        <div className="md:pt-6">
          <SwitchField name="isEnabled" label="On" defaultChecked={initial?.isEnabled ?? true} />
        </div>
      </div>
    </AdminForm>
  );
}
