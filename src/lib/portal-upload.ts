import { requestPortalUploadAction } from "@/app/portal/(app)/messages/actions";
import { putSignedUpload } from "@/lib/signed-upload";
import type { NewEnquiryAttachment } from "@/types/services";

/** Uploads a message attachment straight to the client's private folder through a one-time URL. */
export async function uploadPortalAttachment(file: File): Promise<NewEnquiryAttachment> {
  const ticket = await requestPortalUploadAction({ filename: file.name, mimeType: file.type, sizeBytes: file.size });
  if (!ticket.ok || !ticket.data) throw new Error(ticket.ok ? "The upload couldn't start." : ticket.message);
  const path = await putSignedUpload(ticket.data, file, `${file.name} didn't upload. Please try again.`);
  return { path, filename: file.name };
}
