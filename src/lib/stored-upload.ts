import "server-only";
import { ConflictError } from "@/lib/errors";
import { objectInfo, privateBucket, removeObjects } from "@/lib/storage";
import { formatBytes } from "@/lib/utils";
import type { StoredObjectInfo, UploadRules } from "@/types/services";

/** A file name safe to put in a storage path: letters, digits, dots and dashes, the last 120 of them. */
export const safeFileName = (filename: string, fallback: string) => filename.replace(/[^\w.-]+/g, "-").replace(/^-+|-+$/g, "").slice(-120) || fallback;

/**
 * Checks a file the browser sent through an upload ticket: it is in the folder the ticket was for, it arrived, and
 * storage (not the browser) says it is a type and size the rules take. A file that fails is deleted so it can't linger.
 */
export async function checkStoredUpload(path: string, folder: string, rules: UploadRules): Promise<StoredObjectInfo> {
  if (!path.startsWith(folder)) throw new ConflictError("Upload the file again.", "file");
  const info = await objectInfo(privateBucket(), path);
  if (!info) throw new ConflictError("The file didn't finish uploading. Please choose it again.", "file");
  const type = info.mimeType.split(";")[0]!.trim();
  if (!rules.types.includes(type) || info.size > rules.maxBytes) {
    await removeObjects(privateBucket(), [path]).catch((error: unknown) => console.error("[files] could not delete a refused upload", error));
    throw new ConflictError(`Upload ${rules.kinds}, up to ${formatBytes(rules.maxBytes)}.`, "file");
  }
  return info;
}
