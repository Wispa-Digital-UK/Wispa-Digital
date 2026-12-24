"use client";

import { FileUploadField } from "@/components/admin/fields";
import { HR_DOCUMENT_ACCEPT, HR_DOCUMENT_RULES } from "@/config/hiring";
import { uploadHrDocument } from "@/lib/hr-document-upload";
import type { HrDocumentFileFieldProps } from "@/types/hiring";

/** An HR file, uploaded straight to private storage for the folder it is going into. */
export function HrDocumentFileField({ folderId, label, current }: HrDocumentFileFieldProps) {
  return (
    <FileUploadField
      label={label}
      hint={`${HR_DOCUMENT_RULES.kinds}, up to 25 MB.`}
      current={current}
      rules={HR_DOCUMENT_RULES}
      accept={HR_DOCUMENT_ACCEPT}
      upload={(file) => uploadHrDocument(folderId, file)}
    />
  );
}
