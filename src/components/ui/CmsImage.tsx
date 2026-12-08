import Image from "next/image";
import { cn } from "@/lib/utils";
import type { ImageRef } from "@/types/content";

interface CmsImageProps {
  image: ImageRef;
  className?: string;
  /** Fill the parent (which must be `relative`) instead of using intrinsic size. */
  fill?: boolean;
  sizes?: string;
  priority?: boolean;
  /** Override the stored alt, e.g. "" for decorative use. */
  alt?: string;
}

const optimisable = (src: string) => src.startsWith("/") || /^https:\/\/[^/]+\.supabase\.co\//.test(src);

/** Renders an ImageRef from the CMS. Unknown hosts (URL fallback) skip optimisation. */
export function CmsImage({ image, className, fill, sizes, priority, alt }: CmsImageProps) {
  const unoptimized = !optimisable(image.src) || image.src.endsWith(".svg");
  const altText = alt ?? image.alt;

  if (fill || !image.width || !image.height) {
    return (
      <Image
        src={image.src}
        alt={altText}
        fill
        sizes={sizes ?? "100vw"}
        priority={priority}
        unoptimized={unoptimized}
        className={cn("object-cover", className)}
      />
    );
  }

  return (
    <Image
      src={image.src}
      alt={altText}
      width={image.width}
      height={image.height}
      sizes={sizes}
      priority={priority}
      unoptimized={unoptimized}
      className={className}
    />
  );
}
