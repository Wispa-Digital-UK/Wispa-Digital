import { SelectField, SwitchField, TextField } from "@/components/admin/fields";
import { documentCategoryLabels } from "@/config/portal";
import { labelOptions } from "@/lib/form-fields";
import type { DocumentFieldsProps } from "@/types/admin";
import { ProjectFileField } from "./ProjectFileField";

/** A file shared on a project: a contract, brief, design or report. */
export function DocumentFields({ projectId }: DocumentFieldsProps) {
  return (
    <>
      <ProjectFileField projectId={projectId} kind="documents" label="File" />
      <TextField name="title" label="Title" required maxLength={160} autoComplete="off" placeholder="Signed contract" />
      <SelectField name="category" label="Category" options={labelOptions(documentCategoryLabels)} defaultValue="other" required />
      <SwitchField name="clientVisible" label="Show in the client portal" description="The client can download it from their Documents page." defaultChecked />
    </>
  );
}
