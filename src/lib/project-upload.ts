import { requestProjectUploadAction } from "@/app/admin/(shell)/projects/actions";
import { putSignedUpload } from "@/lib/signed-upload";
import type { ProjectFileKind } from "@/types/services";

/** Uploads a deliverable or document straight to the client's private folder through a one-time URL. */
export async function uploadProjectFile(projectId: string, kind: ProjectFileKind, file: File): Promise<{ path: string; filename: string }> {
  const ticket = await requestProjectUploadAction(projectId, { kind, filename: file.name });
  if (!ticket.ok || !ticket.data) throw new Error(ticket.ok ? "The upload couldn't start." : ticket.message);
  const path = await putSignedUpload(ticket.data, file, `${file.name} didn't upload. Please try again.`);
  return { path, filename: file.name };
}
