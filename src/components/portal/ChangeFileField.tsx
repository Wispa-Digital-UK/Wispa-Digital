"use client";

import { FileUploadField } from "@/components/admin/fields";
import { PROJECT_FILE_ACCEPT, PROJECT_FILE_RULES } from "@/config/projects";
import { uploadChangeFile } from "@/lib/change-upload";

/** An optional file with a request for changes, uploaded straight to the client's changes/ folder. */
export function ChangeFileField() {
  return (
    <FileUploadField
      label="Attach a file (optional)"
      hint="A marked-up screenshot or a document helps. Up to 50 MB."
      rules={PROJECT_FILE_RULES}
      accept={PROJECT_FILE_ACCEPT}
      upload={uploadChangeFile}
    />
  );
}
