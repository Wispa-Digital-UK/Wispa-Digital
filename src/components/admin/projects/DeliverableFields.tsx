import { SelectField, SwitchField, TextareaField, TextField } from "@/components/admin/fields";
import { staffDeliverableLabels } from "@/config/projects";
import { labelOptions } from "@/lib/form-fields";
import type { DeliverableFieldsProps } from "@/types/admin";
import { ProjectFileField } from "./ProjectFileField";

/** A deliverable: what it is, its file, where it stands and whether the client sees it. A new file raises its version. */
export function DeliverableFields({ projectId, deliverable, canPublish }: DeliverableFieldsProps) {
  return (
    <>
      <TextField name="title" label="Title" required defaultValue={deliverable?.title} maxLength={160} autoComplete="off" placeholder="Homepage design" />
      <TextareaField name="description" label="Description" rows={3} maxLength={2000} defaultValue={deliverable?.description} hint="The client reads this." />
      <ProjectFileField
        projectId={projectId}
        kind="deliverables"
        label="File"
        current={deliverable?.fileName}
        hint={deliverable?.fileName ? `A new file makes this version ${deliverable.version + 1}.` : undefined}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField
          name="status"
          label="Status"
          options={labelOptions(staffDeliverableLabels)}
          defaultValue={deliverable?.status ?? "in_progress"}
          required
          hint="Submitted asks the client to approve it."
        />
        <TextField name="dueDate" label="Due" type="date" defaultValue={deliverable?.dueDate} />
      </div>
      <TextareaField name="internalNotes" label="Team notes" rows={2} maxLength={2000} defaultValue={deliverable?.internalNotes} hint="Only the team sees these." />
      {canPublish ? (
        <SwitchField name="clientVisible" label="Show in the client portal" defaultChecked={deliverable?.clientVisible ?? false} />
      ) : deliverable?.clientVisible ? (
        <input type="hidden" name="clientVisible" value="on" />
      ) : null}
    </>
  );
}
