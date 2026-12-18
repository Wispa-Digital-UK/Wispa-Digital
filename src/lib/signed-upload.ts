import type { SignedUpload } from "@/types/services";

/** PUTs a file to a one-time storage URL (same request shape as supabase-js uploadToSignedUrl). */
export async function putSignedUpload(ticket: SignedUpload, file: File, failure: string): Promise<string> {
  const body = new FormData();
  body.append("cacheControl", "3600");
  body.append("", file);
  const response = await fetch(ticket.signedUrl, { method: "PUT", headers: { "x-upsert": "false" }, body });
  if (!response.ok) throw new Error(failure);
  return ticket.path;
}
