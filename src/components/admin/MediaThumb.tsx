import Image from "next/image";
import { cn } from "@/lib/utils";

const optimisable = (src: string) => /^https:\/\/[^/]+\.supabase\.co\//.test(src) && !src.endsWith(".svg") && !src.endsWith(".ico");

/** Square, letterboxed preview of an image URL for admin grids and fields. */
export function MediaThumb({ src, alt, className, sizes = "160px" }: { src: string; alt: string; className?: string; sizes?: string }) {
  return (
    <span
      className={cn(
        "relative block overflow-hidden rounded-lg border border-ink-100 bg-[repeating-conic-gradient(var(--color-ink-100)_0%_25%,white_0%_50%)] bg-[length:16px_16px]",
        className,
      )}
    >
      <Image src={src} alt={alt} fill sizes={sizes} unoptimized={!optimisable(src)} className="object-contain" />
    </span>
  );
}
