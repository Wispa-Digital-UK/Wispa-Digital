import { ATTACHMENT_MAX_BYTES, ATTACHMENT_MIME_TYPES } from "@/config/options";

/** Why a file can't be attached, or null when it's fine. Checked on picking, so nobody waits for a refusal. */
export function attachmentProblem(file: File): string | null {
  if (!(ATTACHMENT_MIME_TYPES as readonly string[]).includes(file.type)) return `${file.name}: attach PDFs, Office files, images, text or a zip.`;
  if (file.size > ATTACHMENT_MAX_BYTES) return `${file.name} is over 10 MB.`;
  return null;
}
