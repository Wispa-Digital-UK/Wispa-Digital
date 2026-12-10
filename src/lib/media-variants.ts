import type { ImageLoaderProps } from "next/image";

/*
 * Library images are stored as WebP at a few fixed widths, in one folder per image:
 *   uploads/2026/12/<uuid>/640.webp, …/1024.webp, …/2048.webp
 * The largest is the image's URL. Every smaller width follows from it, so the site builds a
 * srcset with no database lookup and no image optimiser in front of Storage.
 */

export const VARIANT_WIDTHS = [640, 1024, 1600, 2048] as const;
const MAX_WIDTH = VARIANT_WIDTHS[VARIANT_WIDTHS.length - 1];

const VARIANT_SRC = /^(https:\/\/[^/]+\.supabase\.co\/.+\/uploads\/\d{4}\/\d{2}\/[0-9a-f-]{36})\/(\d+)\.webp$/;

/**
 * Widths stored for an image `width` px wide: the standard widths comfortably below it, then
 * its own width (capped at 2048). A standard width within 15% of the top one would add nothing.
 */
export function variantWidths(width: number): number[] {
  const top = Math.min(width, MAX_WIDTH);
  return [...VARIANT_WIDTHS.filter((w) => w < top * 0.85), top];
}

export const variantPath = (folder: string, width: number) => `${folder}/${width}.webp`;

/** The folder and stored widths behind a library image URL, or null for any other image. */
export function parseVariantSrc(src: string): { folder: string; widths: number[] } | null {
  const match = VARIANT_SRC.exec(src);
  return match ? { folder: match[1], widths: variantWidths(Number(match[2])) } : null;
}

export const isVariantSrc = (src: string) => VARIANT_SRC.test(src);

/** next/image loader: the smallest stored width that still covers the requested one. */
export function variantLoader({ src, width }: ImageLoaderProps): string {
  const parsed = parseVariantSrc(src);
  if (!parsed) return src;
  return variantPath(parsed.folder, parsed.widths.find((w) => w >= width) ?? parsed.widths[parsed.widths.length - 1]);
}

/** A `w`-descriptor srcset, for images with no stored dimensions (rich text). */
export function variantSrcSet(src: string): string | null {
  const parsed = parseVariantSrc(src);
  if (!parsed || parsed.widths.length < 2) return null;
  return parsed.widths.map((w) => `${variantPath(parsed.folder, w)} ${w}w`).join(", ");
}
