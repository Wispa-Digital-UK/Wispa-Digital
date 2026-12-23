import { requestProjectUploadAction } from "@/app/admin/(shell)/projects/actions";
import { PROJECT_FILE_RULES } from "@/config/projects";
import { sendToStorage } from "@/lib/signed-upload";
import type { ProjectFileKind } from "@/types/services";

/** Uploads a deliverable or document straight to the client's private folder through a one-time URL. */
export async function uploadProjectFile(projectId: string, kind: ProjectFileKind, file: File): Promise<{ path: string; filename: string }> {
  const path = await sendToStorage(file, PROJECT_FILE_RULES, () => requestProjectUploadAction(projectId, { kind, filename: file.name }));
  return { path, filename: file.name };
}
