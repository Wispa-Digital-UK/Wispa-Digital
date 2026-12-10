import Image from "next/image";
import { isOptimisableCmsImage } from "@/lib/images";
import { cn } from "@/lib/utils";
import type { CmsImageProps } from "@/types/ui";

/** Renders an ImageRef from the CMS. Unknown hosts (URL fallback) skip optimisation. */
export function CmsImage({ image, className, fill, sizes, priority, alt }: CmsImageProps) {
  const unoptimized = !isOptimisableCmsImage(image.src);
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
