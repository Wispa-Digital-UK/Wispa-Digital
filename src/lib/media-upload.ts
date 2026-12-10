import { finalizeUploadAction, requestUploadAction } from "@/app/admin/(shell)/media/actions";
import { MEDIA_MIME_TYPES } from "@/config/options";
import { isVideoMime, maxBytesFor, tooLargeMessage } from "@/lib/media-kinds";
import { captureFrame, loadVideo, posterTime } from "@/lib/video-frame";
import { mediaToImageRef } from "@/models/system";
import type { UploadStage } from "@/types/admin";
import type { ImageRef } from "@/types/content";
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

const baseName = (name: string) => name.replace(/\.[^.]+$/, "");

const altFromName = (name: string) => baseName(name).replace(/[-_]+/g, " ").trim();

/** Size, length and an automatic poster for a video file. The poster is optional: without it the video still uploads. */
async function readVideoFile(file: File) {
  const objectUrl = URL.createObjectURL(file);
  try {
    const video = await loadVideo(objectUrl);
    const details = { width: video.videoWidth || null, height: video.videoHeight || null, durationSeconds: Number.isFinite(video.duration) ? video.duration : null };
    let poster: ImageRef | null = null;
    try {
      const frame = await captureFrame(video, posterTime(details.durationSeconds ?? 0));
      const item = await uploadMediaFile(new File([frame], `${baseName(file.name)}-poster.jpg`, { type: "image/jpeg" }));
      poster = mediaToImageRef(item);
    } catch (error) {
      console.warn("[media] no automatic poster", error);
    }
    return { ...details, poster };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Uploads one file to Supabase Storage via a signed URL, then records it in the Media Library;
 * images are optimised on the server in that second step.
 */
export async function uploadMediaFile(file: File, onStage?: (stage: UploadStage) => void): Promise<MediaItem> {
  if (!(MEDIA_MIME_TYPES as readonly string[]).includes(file.type)) {
    throw new Error("Only images (PNG, JPG, WebP, GIF, AVIF, SVG, ICO) and MP4 or WebM videos can be uploaded.");
  }
  if (file.size > maxBytesFor(file.type)) throw new Error(tooLargeMessage(file.type));

  const video = isVideoMime(file.type) ? await readVideoFile(file) : null;

  const ticket = await requestUploadAction({ filename: file.name, mimeType: file.type, sizeBytes: file.size });
  if (!ticket.ok || !ticket.data) throw new Error(ticket.ok ? "Upload failed." : ticket.message);

  // Same request shape as supabase-js uploadToSignedUrl, straight to Storage.
  const body = new FormData();
  body.append("cacheControl", "31536000");
  body.append("", file);
  const response = await fetch(ticket.data.signedUrl, { method: "PUT", headers: { "x-upsert": "false" }, body });
  if (!response.ok) throw new Error(`Upload failed (${response.status}).`);

  onStage?.(video ? "saving" : "optimising");
  const { width, height } = video ?? (await readDimensions(file));
  const saved = await finalizeUploadAction({
    path: ticket.data.path,
    filename: file.name,
    mimeType: file.type,
    sizeBytes: file.size,
    width,
    height,
    alt: altFromName(file.name),
    durationSeconds: video?.durationSeconds ?? null,
    poster: video?.poster ?? null,
  });
  if (!saved.ok || !saved.data) throw new Error(saved.ok ? "Upload failed." : saved.message);
  return saved.data;
}
