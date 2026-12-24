import { RefreshCw } from "lucide-react";
import { replaceDocumentAction } from "@/app/admin/(shell)/hiring/documents/actions";
import { HrDocumentFileField } from "@/components/admin/hiring/HrDocumentFileField";
import { FormDialog } from "@/components/admin/projects/FormDialog";
import type { ReplaceDocumentDialogProps } from "@/types/hiring";

/** Uploads a newer version of a file; its name, tags and links stay, and the old version is deleted. */
export function ReplaceDocumentDialog({ document }: ReplaceDocumentDialogProps) {
  return (
    <FormDialog
      action={replaceDocumentAction.bind(null, document.id)}
      title={`New version of ${document.filename}`}
      description="The old version is deleted once the new one is saved."
      submitLabel="Replace file"
      trigger={<RefreshCw aria-hidden="true" />}
      triggerLabel={`Replace ${document.filename}`}
      triggerVariant="ghost"
      triggerSize="sm"
    >
      <HrDocumentFileField folderId={document.folderId} label="New version" current={document.filename} />
    </FormDialog>
  );
}
