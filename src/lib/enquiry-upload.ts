import { requestAttachmentUploadAction } from "@/app/(website)/contact/actions";
import { ATTACHMENT_MAX_BYTES, ATTACHMENT_MIME_TYPES } from "@/config/options";
import { putSignedUpload } from "@/lib/signed-upload";
import type { NewEnquiryAttachment } from "@/types/services";

/** Why a file can't be attached, or null when it's fine. Checked on picking, so nobody waits for a refusal. */
export function attachmentProblem(file: File): string | null {
  if (!(ATTACHMENT_MIME_TYPES as readonly string[]).includes(file.type)) return `${file.name}: attach PDFs, Office files, images, text or a zip.`;
  if (file.size > ATTACHMENT_MAX_BYTES) return `${file.name} is over 10 MB.`;
  return null;
}

/** Uploads an attachment straight to private storage through a one-time URL. */
export async function uploadAttachment(file: File): Promise<NewEnquiryAttachment> {
  const ticket = await requestAttachmentUploadAction({ filename: file.name, mimeType: file.type, sizeBytes: file.size });
  if (!ticket.ok || !ticket.data) throw new Error(ticket.ok ? "The upload couldn't start." : ticket.message);
  const path = await putSignedUpload(ticket.data, file, `${file.name} didn't upload. Please try again.`);
  return { path, filename: file.name };
}
