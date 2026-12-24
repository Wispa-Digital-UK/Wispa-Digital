import { PencilLine } from "lucide-react";
import { updateDocumentAction } from "@/app/admin/(shell)/hiring/documents/actions";
import { TextField } from "@/components/admin/fields";
import { DocumentFields } from "@/components/admin/hiring/DocumentFields";
import { FormDialog } from "@/components/admin/projects/FormDialog";
import type { DocumentDetailsDialogProps } from "@/types/hiring";

/** Renames a file, retags it, changes who can open it, or ties it to a candidate or job. */
export function DocumentDetailsDialog({ document, isAdmin, applicants, jobs }: DocumentDetailsDialogProps) {
  return (
    <FormDialog
      action={updateDocumentAction.bind(null, document.id)}
      title="File details"
      submitLabel="Save"
      size="lg"
      trigger={<PencilLine aria-hidden="true" />}
      triggerLabel={`Edit ${document.filename}`}
      triggerVariant="ghost"
      triggerSize="sm"
    >
      <TextField name="filename" label="Name" defaultValue={document.filename} maxLength={200} required />
      <DocumentFields document={document} isAdmin={isAdmin} applicants={applicants} jobs={jobs} />
    </FormDialog>
  );
}
