import { requestShareUploadAction } from "@/app/portal/(app)/documents/actions";
import { PROJECT_FILE_RULES } from "@/config/projects";
import { sendToStorage } from "@/lib/signed-upload";
import type { UploadedFile } from "@/types/services";

/** Uploads a file a client is sharing straight to their private shared/ folder through a one-time URL. */
export async function uploadSharedFile(file: File): Promise<UploadedFile> {
  const path = await sendToStorage(file, PROJECT_FILE_RULES, (mimeType) => requestShareUploadAction({ filename: file.name, mimeType, sizeBytes: file.size }));
  return { path, filename: file.name };
}
