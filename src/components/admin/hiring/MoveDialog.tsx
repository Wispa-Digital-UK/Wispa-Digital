import { FolderInput } from "lucide-react";
import { SelectField } from "@/components/admin/fields";
import { FormDialog } from "@/components/admin/projects/FormDialog";
import type { MoveDialogProps } from "@/types/hiring";

/** Moves a folder or file to another folder (folders may also go to the top level). */
export function MoveDialog({ action, name, folders, currentFolderId, allowTop }: MoveDialogProps) {
  return (
    <FormDialog
      action={action}
      title={`Move ${name}`}
      submitLabel="Move"
      trigger={<FolderInput aria-hidden="true" />}
      triggerLabel={`Move ${name}`}
      triggerVariant="ghost"
      triggerSize="sm"
    >
      <SelectField
        name="folderId"
        label="Move to"
        required
        defaultValue={currentFolderId ?? (allowTop ? "root" : "")}
        emptyLabel={allowTop ? undefined : "Pick a folder"}
        options={[...(allowTop ? [{ value: "root", label: "Top level" }] : []), ...folders]}
      />
    </FormDialog>
  );
}
