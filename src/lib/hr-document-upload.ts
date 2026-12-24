import { requestDocumentUploadAction } from "@/app/admin/(shell)/hiring/documents/actions";
import { HR_DOCUMENT_RULES } from "@/config/hiring";
import { sendToStorage } from "@/lib/signed-upload";

/** Uploads an HR file straight to the private bucket through a one-time link; the folder is checked when the link is made. */
export async function uploadHrDocument(folderId: string, file: File): Promise<{ path: string; filename: string }> {
  const path = await sendToStorage(file, HR_DOCUMENT_RULES, () => requestDocumentUploadAction({ folderId, filename: file.name }));
  return { path, filename: file.name };
}
