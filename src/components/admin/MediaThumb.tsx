import { Film, Play } from "lucide-react";
import { imageProps } from "@/lib/image-props";
import { cn } from "@/lib/utils";
import type { MediaThumbProps } from "@/types/admin";

/** Square, letterboxed preview of an image, or of a video's poster with a play badge. */
export function MediaThumb({ src, alt, className, sizes = "160px", video }: MediaThumbProps) {
  return (
    <span
      className={cn(
        "relative block overflow-hidden rounded-lg border border-ink-100 bg-[repeating-conic-gradient(var(--color-ink-100)_0%_25%,white_0%_50%)] bg-[length:16px_16px]",
        video && "bg-black bg-none",
        className,
      )}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- props come from next/image's getImageProps
        <img {...imageProps({ src, alt, fill: true, sizes, className: "object-contain" })} alt={alt} />
      ) : (
        <Film className="absolute inset-0 m-auto size-6 text-ink-400" aria-label={alt} />
      )}
      {video ? (
        <span className="absolute bottom-1.5 left-1.5 grid size-6 place-items-center rounded-full bg-black/60 text-white" aria-hidden="true">
          <Play className="size-3 fill-current" />
        </span>
      ) : null}
    </span>
  );
}
