import { requestPortalUploadAction } from "@/app/portal/(app)/messages/actions";
import { ATTACHMENT_RULES } from "@/config/options";
import { sendToStorage } from "@/lib/signed-upload";
import type { NewEnquiryAttachment } from "@/types/services";

/** Uploads a message attachment straight to the client's private folder through a one-time URL. */
export async function uploadPortalAttachment(file: File): Promise<NewEnquiryAttachment> {
  const path = await sendToStorage(file, ATTACHMENT_RULES, (mimeType) => requestPortalUploadAction({ filename: file.name, mimeType, sizeBytes: file.size }));
  return { path, filename: file.name };
}
