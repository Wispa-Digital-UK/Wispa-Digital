import { CmsImage } from "@/components/ui/CmsImage";
import type { DetailCoverProps } from "@/types/site";

/** A detail page's wide cover image, the page's largest paint, so it loads first. */
export function DetailCover({ image }: DetailCoverProps) {
  return (
    <div className="wrap max-w-[1120px]">
      <div className="relative aspect-[16/9] overflow-hidden rounded-panel bg-surface-2">
        <CmsImage image={image} fill preload sizes="(min-width: 1180px) 1120px, 100vw" />
      </div>
    </div>
  );
}
