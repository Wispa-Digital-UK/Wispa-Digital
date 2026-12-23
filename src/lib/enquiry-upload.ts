import { requestAttachmentUploadAction } from "@/app/(website)/contact/actions";
import { ATTACHMENT_RULES } from "@/config/options";
import { sendToStorage } from "@/lib/signed-upload";
import type { NewEnquiryAttachment } from "@/types/services";

/** Uploads an attachment straight to private storage through a one-time URL. */
export async function uploadAttachment(file: File): Promise<NewEnquiryAttachment> {
  const path = await sendToStorage(file, ATTACHMENT_RULES, (mimeType) => requestAttachmentUploadAction({ filename: file.name, mimeType, sizeBytes: file.size }));
  return { path, filename: file.name };
}
