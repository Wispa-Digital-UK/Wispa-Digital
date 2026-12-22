"use client";

import { AdminForm } from "@/components/admin/AdminForm";
import { EditorLayout } from "@/components/admin/EditorLayout";
import { FormSection } from "@/components/admin/FormSection";
import { SelectField, SwitchField, TextareaField, TextField } from "@/components/admin/fields";
import { projectStatusLabels } from "@/config/portal";
import { labelOptions, toSelectOptions } from "@/lib/form-fields";
import type { ProjectFormProps } from "@/types/forms";

export function ProjectForm({ action, initial, clients, defaultClientId }: ProjectFormProps) {
  return (
    <AdminForm action={action} submitLabel={initial ? "Save changes" : "Create project"}>
      <EditorLayout
        main={
          <>
            <FormSection title="The project" description="The name and summary show in the client portal when the project is shared.">
              {initial ? (
                <div>
                  <input type="hidden" name="clientId" value={initial.clientId} />
                  <p className="text-[13px] font-medium text-ink-800">Client</p>
                  <p className="mt-1 text-sm text-ink-900">{initial.clientName}</p>
                  <p className="mt-1 text-[13px] text-ink-500">A project stays with its client: its files, contacts and portal access are theirs.</p>
                </div>
              ) : (
                <SelectField name="clientId" label="Client" options={toSelectOptions(clients)} emptyLabel="Choose a client" defaultValue={defaultClientId} required />
              )}
              <TextField name="name" label="Name" required defaultValue={initial?.name} maxLength={160} autoComplete="off" placeholder="Website rebuild" />
              <TextareaField name="summary" label="Summary" rows={3} maxLength={2000} defaultValue={initial?.summary} placeholder="What we're making, in a sentence or two." />
            </FormSection>
            <FormSection title="Dates and budget">
              <div className="grid gap-5 sm:grid-cols-3">
                <TextField name="startDate" label="Start" type="date" defaultValue={initial?.startDate} />
                <TextField name="dueDate" label="Due" type="date" defaultValue={initial?.dueDate} />
                <TextField name="budget" label="Budget (£)" type="number" defaultValue={initial?.budget} placeholder="0" hint="Team only." />
              </div>
            </FormSection>
            <FormSection title="Team notes">
              <TextareaField name="internalNotes" label="Notes" rows={4} maxLength={4000} defaultValue={initial?.internalNotes} hint="Only the team sees these." />
            </FormSection>
          </>
        }
        aside={
          <FormSection title="Status" description="Health is worked out from its dates, tasks and milestones.">
            <SelectField name="status" label="Status" options={labelOptions(projectStatusLabels)} defaultValue={initial?.status ?? "planning"} required />
            <TextField name="progress" label="Progress (%)" type="number" defaultValue={initial?.progress ?? 0} hint="Moves by itself as milestones are done. Set it by hand only for a project without milestones." />
            <SwitchField name="clientVisible" label="Show in the client portal" description="Their logins see it, its milestones and shared files." defaultChecked={initial?.clientVisible ?? true} />
          </FormSection>
        }
      />
    </AdminForm>
  );
}
