import Image from "next/image";
import type { PageThumbnailProps } from "@/types/admin";

/** The page's image in the Pages list, cropped to 16:10. */
export function PageThumbnail({ image }: PageThumbnailProps) {
  return (
    <div className="relative aspect-[16/10] bg-ink-100">
      <Image src={image} alt="" fill sizes="(min-width: 640px) 144px, 112px" className="object-cover" />
    </div>
  );
}
