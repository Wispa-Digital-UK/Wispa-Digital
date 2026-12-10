import { getImageProps } from "next/image";
import { preload as preloadResource } from "react-dom";
import { isOptimisableCmsImage } from "@/lib/images";
import { isVariantSrc, variantLoader } from "@/lib/media-variants";
import type { ImagePropsOptions } from "@/types/ui";

/**
 * <img> props for a CMS or library image, usable from server and client components alike.
 * Library images already exist as WebP sizes, so their srcset points straight at Storage;
 * anything else goes through Next's optimiser when it can reach it. Images with no stored
 * size fill their parent.
 */
export function imageProps({ src, alt, width, height, fill, sizes, preload, className }: ImagePropsOptions) {
  const variant = isVariantSrc(src);
  const sized = !fill && width && height;
  const { props } = getImageProps({
    src,
    alt,
    className,
    preload,
    ...(sized ? { width, height, sizes } : { fill: true, sizes: sizes ?? "100vw" }),
    ...(variant ? { loader: variantLoader } : { unoptimized: !isOptimisableCmsImage(src) }),
  });
  // getImageProps can't add the <link rel="preload"> that <Image preload> does.
  if (preload) preloadResource(props.src, { as: "image", imageSrcSet: props.srcSet, imageSizes: props.sizes, fetchPriority: "high" });
  return props;
}
