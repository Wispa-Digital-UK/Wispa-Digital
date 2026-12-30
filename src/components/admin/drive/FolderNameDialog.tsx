import { Pencil } from "lucide-react";
import { saveFolderNameAction } from "@/app/admin/(shell)/hiring/settings/drive-actions";
import { FolderNameField } from "@/components/admin/drive/FolderNameField";
import { FormDialog } from "@/components/admin/projects/FormDialog";
import type { FolderNameDialogProps } from "@/types/drive";

/** Changes one folder's name, for a department or a job. */
export function FolderNameDialog({ kind, row, above }: FolderNameDialogProps) {
  return (
    <FormDialog
      action={saveFolderNameAction.bind(null, kind, row.id)}
      title={`Folder for ${row.name}`}
      description="The folder in Google Drive gets the new name. The CVs in it stay where they are."
      submitLabel="Save"
      trigger={<Pencil aria-hidden="true" />}
      triggerLabel={`Change the folder name of ${row.name}`}
      triggerVariant="ghost"
      triggerSize="sm"
      size="sm"
    >
      <FolderNameField fallback={row.name} defaultValue={row.folder ?? ""} above={above} below={kind === "department" ? ["Job", "Year", "Name - CV.pdf"] : ["Year", "Name - CV.pdf"]} />
    </FormDialog>
  );
}
