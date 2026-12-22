"use client";

import { AdminForm } from "@/components/admin/AdminForm";
import { EditorLayout } from "@/components/admin/EditorLayout";
import { FormSection } from "@/components/admin/FormSection";
import { SelectField, TextareaField, TextField } from "@/components/admin/fields";
import { clientStatusLabels } from "@/config/crm";
import { labelOptions } from "@/lib/form-fields";
import type { ClientFormProps } from "@/types/forms";

export function ClientForm({ action, initial }: ClientFormProps) {
  return (
    <AdminForm action={action} submitLabel={initial ? "Save changes" : "Add client"}>
      <EditorLayout
        main={
          <>
            <FormSection title="Who they are" description="Add the people you deal with as contacts on the client’s page.">
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField name="name" label="Name" required defaultValue={initial?.name} maxLength={160} autoComplete="off" hint="The person or business you bill." />
                <TextField name="company" label="Company" defaultValue={initial?.company} maxLength={160} autoComplete="off" />
                <TextField name="email" label="Email" type="email" defaultValue={initial?.email} maxLength={200} autoComplete="off" hint="Project emails go here when a project has no main contact." />
                <TextField name="phone" label="Phone" type="tel" defaultValue={initial?.phone} maxLength={40} autoComplete="off" />
                <TextField name="website" label="Website" type="url" defaultValue={initial?.website} maxLength={500} placeholder="https://" />
              </div>
              <TextareaField name="address" label="Address" rows={3} maxLength={500} defaultValue={initial?.address} />
            </FormSection>
            <FormSection title="Notes">
              <TextareaField name="notes" label="About this client" rows={5} maxLength={5000} defaultValue={initial?.notes} placeholder="What they do, how they like to work…" />
            </FormSection>
          </>
        }
        aside={
          <FormSection title="Status" description="Health follows their running projects: at risk once one is at risk, critical once one is past its due date.">
            <SelectField name="status" label="Status" options={labelOptions(clientStatusLabels)} defaultValue={initial?.status ?? "active"} required />
          </FormSection>
        }
      />
    </AdminForm>
  );
}
