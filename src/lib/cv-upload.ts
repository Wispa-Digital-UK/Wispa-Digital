import { requestCvUploadAction } from "@/app/(website)/careers/apply/actions";
import { CV_MAX_BYTES, CV_MIME_TYPES } from "@/config/options";

/** Why a CV can't be sent, or null when it's fine. Checked before uploading so nobody waits for a refusal. */
export function cvProblem(file: File): string | null {
  if (!(CV_MIME_TYPES as readonly string[]).includes(file.type)) return "Attach your CV as a PDF or Word document.";
  if (file.size > CV_MAX_BYTES) return "Your CV must be 5 MB or smaller.";
  return null;
}

/** Uploads a CV straight to private storage through a one-time URL; returns where it was stored. */
export async function uploadCv(file: File): Promise<string> {
  const ticket = await requestCvUploadAction({ filename: file.name, mimeType: file.type, sizeBytes: file.size });
  if (!ticket.ok || !ticket.data) throw new Error(ticket.ok ? "The upload couldn't start." : ticket.message);

  // Same request shape as supabase-js uploadToSignedUrl.
  const body = new FormData();
  body.append("cacheControl", "3600");
  body.append("", file);
  const response = await fetch(ticket.data.signedUrl, { method: "PUT", headers: { "x-upsert": "false" }, body });
  if (!response.ok) throw new Error("Your CV didn't upload. Please try again.");
  return ticket.data.path;
}
