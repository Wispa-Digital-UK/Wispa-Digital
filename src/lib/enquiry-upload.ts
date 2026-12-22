import { requestAttachmentUploadAction } from "@/app/(website)/contact/actions";
import { putSignedUpload } from "@/lib/signed-upload";
import type { NewEnquiryAttachment } from "@/types/services";

/** Uploads an attachment straight to private storage through a one-time URL. */
export async function uploadAttachment(file: File): Promise<NewEnquiryAttachment> {
  const ticket = await requestAttachmentUploadAction({ filename: file.name, mimeType: file.type, sizeBytes: file.size });
  if (!ticket.ok || !ticket.data) throw new Error(ticket.ok ? "The upload couldn't start." : ticket.message);
  const path = await putSignedUpload(ticket.data, file, `${file.name} didn't upload. Please try again.`);
  return { path, filename: file.name };
}
