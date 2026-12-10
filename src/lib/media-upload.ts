import { finalizeUploadAction, requestUploadAction } from "@/app/admin/(shell)/media/actions";
import { MEDIA_MAX_BYTES, MEDIA_MIME_TYPES } from "@/config/options";
import type { MediaItem } from "@/types/models/system";

async function readDimensions(file: File): Promise<Pick<MediaItem, "width" | "height">> {
  if (file.type === "image/svg+xml" || file.type.includes("icon")) return { width: null, height: null };
  try {
    const bitmap = await createImageBitmap(file);
    const size = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return size;
  } catch {
    return { width: null, height: null };
  }
}

const altFromName = (name: string) =>
  name
    .replace(/\.[^.]+$/, "")
    .replace(/[-_]+/g, " ")
    .trim();

/** Uploads one file to Supabase Storage via a signed URL and records it in the Media Library. */
export async function uploadMediaFile(file: File): Promise<MediaItem> {
  if (!(MEDIA_MIME_TYPES as readonly string[]).includes(file.type)) {
    throw new Error("Only images can be uploaded (PNG, JPG, WebP, GIF, AVIF, SVG, ICO).");
  }
  if (file.size > MEDIA_MAX_BYTES) throw new Error("File is larger than 10 MB.");

  const ticket = await requestUploadAction({ filename: file.name, mimeType: file.type, sizeBytes: file.size });
  if (!ticket.ok || !ticket.data) throw new Error(ticket.ok ? "Upload failed." : ticket.message);

  // Same request shape as supabase-js uploadToSignedUrl, straight to Storage.
  const body = new FormData();
  body.append("cacheControl", "31536000");
  body.append("", file);
  const response = await fetch(ticket.data.signedUrl, { method: "PUT", headers: { "x-upsert": "false" }, body });
  if (!response.ok) throw new Error(`Upload failed (${response.status}).`);

  const { width, height } = await readDimensions(file);
  const saved = await finalizeUploadAction({
    path: ticket.data.path,
    filename: file.name,
    mimeType: file.type,
    sizeBytes: file.size,
    width,
    height,
    alt: altFromName(file.name),
  });
  if (!saved.ok || !saved.data) throw new Error(saved.ok ? "Upload failed." : saved.message);
  return saved.data;
}
