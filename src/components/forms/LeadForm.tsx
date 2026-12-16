"use client";

import { AdminForm } from "@/components/admin/AdminForm";
import { EditorLayout } from "@/components/admin/EditorLayout";
import { FormSection } from "@/components/admin/FormSection";
import { DateTimeField, SelectField, TextareaField, TextField } from "@/components/admin/fields";
import { leadPriorityLabels, leadSourceLabels, leadStages } from "@/config/crm";
import { labelOptions } from "@/lib/form-fields";
import type { LeadFormProps } from "@/types/forms";
import { LEAD_STAGES } from "@/types/models/crm";

const stageOptions = LEAD_STAGES.map((stage) => ({ value: stage, label: leadStages[stage].label }));

export function LeadForm({ action, initial, team }: LeadFormProps) {
  return (
    <AdminForm action={action} submitLabel={initial ? "Save changes" : "Add lead"}>
      <EditorLayout
        main={
          <>
            <FormSection title="Contact" description="An email or a phone number is enough to start.">
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField name="name" label="Name" required defaultValue={initial?.name} maxLength={160} autoComplete="off" />
                <TextField name="company" label="Company" defaultValue={initial?.company} maxLength={160} autoComplete="off" />
                <TextField name="email" label="Email" type="email" defaultValue={initial?.email} maxLength={200} autoComplete="off" />
                <TextField name="phone" label="Phone" type="tel" defaultValue={initial?.phone} maxLength={40} autoComplete="off" />
              </div>
            </FormSection>
            <FormSection title="The work">
              <TextField
                name="budget"
                label="Budget"
                defaultValue={initial?.budget}
                placeholder="12500"
                hint="In pounds. Leave empty if it isn’t known yet."
              />
              <TextareaField
                name="details"
                label="What they need"
                rows={6}
                maxLength={5000}
                defaultValue={initial?.details}
                placeholder="Scope, timeline, how they found us…"
              />
            </FormSection>
          </>
        }
        aside={
          <>
            <FormSection title="Pipeline">
              <SelectField name="stage" label="Stage" options={stageOptions} defaultValue={initial?.stage ?? "new"} required />
              <SelectField name="priority" label="Priority" options={labelOptions(leadPriorityLabels)} defaultValue={initial?.priority ?? "medium"} required />
              <SelectField name="source" label="Source" options={labelOptions(leadSourceLabels)} defaultValue={initial?.source ?? "website"} required />
            </FormSection>
            <FormSection title="Owner">
              <SelectField name="assignedTo" label="Assigned to" options={team} emptyLabel="Nobody" defaultValue={initial?.assignedTo} />
              <DateTimeField name="nextFollowUp" label="Next follow-up" defaultValue={initial?.nextFollowUp} />
            </FormSection>
          </>
        }
      />
    </AdminForm>
  );
}
