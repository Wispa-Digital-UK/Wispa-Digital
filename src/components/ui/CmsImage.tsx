import { imageProps } from "@/lib/image-props";
import { cn } from "@/lib/utils";
import type { CmsImageProps } from "@/types/ui";

/**
 * Renders an ImageRef from the CMS with a responsive srcset. Library images show their blurred
 * preview as a backdrop until the real image paints over it.
 */
export function CmsImage({ image, className, fill, sizes, preload, alt }: CmsImageProps) {
  const filled = fill || !image.width || !image.height;
  const props = imageProps({
    src: image.src,
    alt: alt ?? image.alt,
    width: image.width,
    height: image.height,
    fill,
    sizes,
    preload,
    className: cn(filled && "object-cover", image.blur && "bg-cover bg-center", className),
  });
  const style = image.blur ? { ...props.style, backgroundImage: `url(${image.blur})` } : props.style;
  // eslint-disable-next-line @next/next/no-img-element -- props come from next/image's getImageProps
  return <img {...props} alt={props.alt} style={style} />;
}
