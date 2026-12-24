import { FolderPlus, PencilLine } from "lucide-react";
import { createFolderAction, updateFolderAction } from "@/app/admin/(shell)/hiring/documents/actions";
import { SelectField, TextField } from "@/components/admin/fields";
import { FormDialog } from "@/components/admin/projects/FormDialog";
import { documentVisibilities } from "@/config/hiring";
import type { FolderDialogProps } from "@/types/hiring";
import { DOCUMENT_VISIBILITIES } from "@/types/models/hiring";

/** Makes a folder in the open one, or edits a folder's name, who sees it, and its department or job. */
export function FolderDialog({ folder, parentId, isAdmin, departments, jobs }: FolderDialogProps) {
  const visibilities = DOCUMENT_VISIBILITIES.filter((value) => isAdmin || value !== "admin_only" || folder?.visibility === "admin_only");
  return (
    <FormDialog
      action={folder ? updateFolderAction.bind(null, folder.id) : createFolderAction.bind(null, parentId ?? "")}
      title={folder ? `Edit ${folder.name}` : "New folder"}
      description="A folder shut to someone hides everything inside it from them too."
      submitLabel={folder ? "Save folder" : "Make folder"}
      trigger={
        folder ? (
          <PencilLine aria-hidden="true" />
        ) : (
          <>
            <FolderPlus aria-hidden="true" /> New folder
          </>
        )
      }
      triggerLabel={folder ? `Edit ${folder.name}` : undefined}
      triggerVariant={folder ? "ghost" : "secondary"}
      triggerSize="sm"
    >
      <TextField name="name" label="Name" defaultValue={folder?.name} maxLength={80} required />
      <SelectField
        name="visibility"
        label="Who can see it"
        defaultValue={folder?.visibility ?? "hr_only"}
        options={visibilities.map((value) => ({ value, label: `${documentVisibilities[value].label}: ${documentVisibilities[value].hint}` }))}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField name="departmentId" label="Department (optional)" defaultValue={folder?.departmentId ?? ""} emptyLabel="None" options={departments} />
        <SelectField name="jobId" label="Job (optional)" defaultValue={folder?.jobId ?? ""} emptyLabel="None" options={jobs.map((job) => ({ value: job.id, label: job.label }))} />
      </div>
    </FormDialog>
  );
}
