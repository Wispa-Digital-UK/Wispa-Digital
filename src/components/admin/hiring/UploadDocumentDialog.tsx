import { Upload } from "lucide-react";
import { saveDocumentAction } from "@/app/admin/(shell)/hiring/documents/actions";
import { DocumentFields } from "@/components/admin/hiring/DocumentFields";
import { HrDocumentFileField } from "@/components/admin/hiring/HrDocumentFileField";
import { FormDialog } from "@/components/admin/projects/FormDialog";
import type { UploadDocumentDialogProps } from "@/types/hiring";

/** Uploads a file into the open folder, straight to private storage, then files it with its tags and links. */
export function UploadDocumentDialog({ folderId, folderName, isAdmin, applicants, jobs }: UploadDocumentDialogProps) {
  return (
    <FormDialog
      action={saveDocumentAction.bind(null, folderId)}
      title={`Upload to ${folderName}`}
      description="Files are private: they open only through short-lived links after a permission check."
      submitLabel="Save file"
      size="lg"
      trigger={
        <>
          <Upload aria-hidden="true" /> Upload
        </>
      }
      triggerVariant="primary"
      triggerSize="sm"
    >
      <HrDocumentFileField folderId={folderId} label="File" />
      <DocumentFields document={null} isAdmin={isAdmin} applicants={applicants} jobs={jobs} />
    </FormDialog>
  );
}
