import { requestChangeUploadAction } from "@/app/portal/(app)/deliverables/actions";
import { PROJECT_FILE_RULES } from "@/config/projects";
import { sendToStorage } from "@/lib/signed-upload";
import type { UploadedFile } from "@/types/services";

/** Uploads a file a client attaches when asking for changes, straight to their private changes/ folder through a one-time URL. */
export async function uploadChangeFile(file: File): Promise<UploadedFile> {
  const path = await sendToStorage(file, PROJECT_FILE_RULES, (mimeType) => requestChangeUploadAction({ filename: file.name, mimeType, sizeBytes: file.size }));
  return { path, filename: file.name };
}
