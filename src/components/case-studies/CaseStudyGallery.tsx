import { CmsImage } from "@/components/ui/CmsImage";
import type { CaseStudyGalleryProps } from "@/types/site";

/** The case study's extra images, two to a row on wider screens. */
export function CaseStudyGallery({ images }: CaseStudyGalleryProps) {
  return (
    <section aria-label="Gallery" className="wrap max-w-[1120px] pb-[clamp(36px,4.5vw,64px)]">
      <ul className="grid grid-cols-2 gap-[clamp(14px,1.6vw,24px)] max-md:grid-cols-1">
        {images.map((image, index) => (
          <li key={`${image.src}-${index}`} className="relative aspect-[4/3] overflow-hidden rounded-panel bg-surface-2 first:col-span-full first:aspect-[16/9]">
            <CmsImage image={image} fill sizes={index === 0 ? "(min-width: 1180px) 1120px, 100vw" : "(min-width: 1180px) 548px, (min-width: 768px) 50vw, 100vw"} />
          </li>
        ))}
      </ul>
    </section>
  );
}
