import Image from "next/image";
import { isOptimisableMedia } from "@/lib/images";
import { cn } from "@/lib/utils";
import type { MediaThumbProps } from "@/types/admin";

/** Square, letterboxed preview of an image URL for admin grids and fields. */
export function MediaThumb({ src, alt, className, sizes = "160px" }: MediaThumbProps) {
  return (
    <span
      className={cn(
        "relative block overflow-hidden rounded-lg border border-ink-100 bg-[repeating-conic-gradient(var(--color-ink-100)_0%_25%,white_0%_50%)] bg-[length:16px_16px]",
        className,
      )}
    >
      <Image src={src} alt={alt} fill sizes={sizes} unoptimized={!isOptimisableMedia(src)} className="object-contain" />
    </span>
  );
}
