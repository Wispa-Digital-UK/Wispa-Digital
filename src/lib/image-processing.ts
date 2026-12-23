import "server-only";
import sharp from "sharp";
import { variantWidths } from "@/lib/media-variants";
import type { EncodedVariant, OptimisedImage } from "@/types/services";

/** WebP at 82 looks the same as the source at normal viewing size and is typically 70–90% smaller than a camera JPEG or PNG. */
const QUALITY = 82;

/** Re-encoded on upload. GIFs (often animated), SVGs and icons are stored as uploaded. */
const OPTIMISABLE = new Set(["image/png", "image/jpeg", "image/webp", "image/avif"]);

export const canOptimise = (mimeType: string) => OPTIMISABLE.has(mimeType);

/**
 * A profile photo: the middle square at `size` pixels, as WebP. Like the site's images it is turned upright first and
 * loses what the camera wrote (GPS, device). Throws when the file isn't an image sharp can read.
 */
export async function squarePhoto(input: Buffer, size: number): Promise<Buffer> {
  return sharp(input).rotate().resize(size, size, { fit: "cover" }).webp({ quality: QUALITY }).toBuffer();
}

/**
 * Turns an upload into WebP sizes for srcset, plus a tiny blurred preview. Sharp drops EXIF
 * (camera, GPS) by default and `rotate()` bakes in the orientation first. Returns null for
 * animated images, which would lose their animation.
 */
export async function optimiseImage(input: Buffer): Promise<OptimisedImage | null> {
  const meta = await sharp(input).metadata();
  if (!meta.width || !meta.height || (meta.pages ?? 1) > 1) return null;
  const width = (meta.orientation ?? 1) >= 5 ? meta.height : meta.width;

  // One size at a time: a 24 MP photo decodes to ~100 MB, so parallel encodes would multiply that.
  const variants: EncodedVariant[] = [];
  for (const target of variantWidths(width)) {
    const { data, info } = await sharp(input)
      .rotate()
      .resize({ width: target, withoutEnlargement: true })
      .webp({ quality: QUALITY, effort: 5, smartSubsample: true })
      .toBuffer({ resolveWithObject: true });
    variants.push({ width: info.width, height: info.height, data });
  }

  const { isOpaque } = await sharp(input).stats();
  const blur = isOpaque
    ? `data:image/webp;base64,${(await sharp(input).rotate().resize({ width: 16 }).webp({ quality: 40 }).toBuffer()).toString("base64")}`
    : null;

  return { variants, blur };
}
