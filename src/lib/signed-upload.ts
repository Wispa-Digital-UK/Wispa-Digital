import { unstable_isUnrecognizedActionError } from "next/navigation";
import { uploadType } from "@/lib/file-check";
import type { ActionResult } from "@/types/actions";
import type { SignedUpload, StorageRefusal, UploadRules } from "@/types/services";

/*
 * The one way files reach private storage from the browser: the server hands out a one-time URL for one path, the
 * browser PUTs the file straight there (large files never pass through our server), and the form then sends only
 * where it landed. Every failure says what went wrong, so the person knows whether to retry, shrink or swap the file.
 */

/** PUTs a file to a one-time storage URL, with the request supabase-js's uploadToSignedUrl makes. Returns where it landed. */
export async function putSignedUpload(ticket: SignedUpload, file: File, type = file.type): Promise<string> {
  const body = new FormData();
  body.append("cacheControl", "3600");
  body.append("", type === file.type ? file : new File([file], file.name, { type }));
  let response: Response;
  try {
    response = await fetch(ticket.signedUrl, { method: "PUT", headers: { "x-upsert": "false" }, body });
  } catch {
    throw new Error(`The connection dropped while sending ${file.name}. Check your internet, then try again.`);
  }
  if (response.ok) return ticket.path;
  const refusal = (await response.json().catch(() => null)) as StorageRefusal | null;
  const said = `${refusal?.statusCode ?? response.status} ${refusal?.error ?? ""} ${refusal?.message ?? ""}`;
  if (/\b413\b|too large|maximum allowed size/i.test(said)) throw new Error(`${file.name} is too large for file storage. Make it smaller (a zip helps), then try again.`);
  if (/\b415\b|mime type|invalid_mime/i.test(said)) throw new Error(`${file.name} isn't a type of file we can store. Use a PDF, Office file, image, text file or zip.`);
  throw new Error(`File storage didn't take ${file.name} just now. Please try again in a minute.`);
}

/**
 * Asks the server for a one-time URL (`ask` gets the type the file will be sent as), then sends the file there.
 * Throws an Error whose message can be shown as it is.
 */
export async function sendToStorage(file: File, rules: UploadRules, ask: (type: string) => Promise<ActionResult<SignedUpload>>): Promise<string> {
  const type = uploadType(file, rules);
  let ticket: ActionResult<SignedUpload>;
  try {
    ticket = await ask(type);
  } catch (error) {
    if (unstable_isUnrecognizedActionError(error)) throw new Error("The site was just updated. Reload the page, then attach the file again.");
    throw new Error(`The connection dropped before ${file.name} could be sent. Check your internet, then try again.`);
  }
  if (!ticket.ok) throw new Error(Object.values(ticket.fieldErrors ?? {})[0]?.[0] ?? ticket.message ?? "The upload couldn't start. Please try again.");
  if (!ticket.data) throw new Error("The upload couldn't start. Please try again.");
  return putSignedUpload(ticket.data, file, type);
}
