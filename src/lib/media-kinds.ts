import { IMAGE_MAX_BYTES, IMAGE_MIME_TYPES, VIDEO_MAX_BYTES, VIDEO_MIME_TYPES, VIDEO_SOURCE_MAX_BYTES } from "@/config/options";
import { formatBytes } from "@/lib/utils";
import type { MediaKind } from "@/types/config";
import type { MediaItem } from "@/types/models/system";

export const isImageMime = (mimeType: string) => (IMAGE_MIME_TYPES as readonly string[]).includes(mimeType);

export const isVideoMime = (mimeType: string) => (VIDEO_MIME_TYPES as readonly string[]).includes(mimeType);

export const mediaKindOf = (mimeType: string): MediaKind => (isVideoMime(mimeType) ? "video" : "image");

export const maxBytesFor = (mimeType: string) => (isVideoMime(mimeType) ? VIDEO_MAX_BYTES : IMAGE_MAX_BYTES);

/** "Videos can be up to 15 MB." */
export const tooLargeMessage = (mimeType: string) =>
  `${isVideoMime(mimeType) ? "Videos" : "Images"} can be up to ${formatBytes(maxBytesFor(mimeType))}.`;

/** The largest file that can be picked: videos are compressed in the browser before they have to fit `maxBytesFor`. */
export const pickableBytesFor = (mimeType: string) => (isVideoMime(mimeType) ? VIDEO_SOURCE_MAX_BYTES : IMAGE_MAX_BYTES);

/** `accept` for a file input that takes `kind` ("any" for both). */
export const acceptFor = (kind: MediaKind | "any") =>
  kind === "image" ? "image/*,.ico" : kind === "video" ? VIDEO_MIME_TYPES.join(",") : `image/*,.ico,${VIDEO_MIME_TYPES.join(",")}`;

/** "1:05" */
export const formatDuration = (seconds: number) => {
  const whole = Math.round(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
};

const YOUTUBE_ID = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/;

/** The video id of a YouTube link, or null. */
export const youtubeId = (src: string) => YOUTUBE_ID.exec(src)?.[1] ?? null;

/** The picture to show for a library file: the image itself, or a video's poster. */
export const thumbnailOf = (item: MediaItem) => (item.kind === "video" ? (item.poster?.src ?? null) : item.url);
