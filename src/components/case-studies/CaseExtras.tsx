import type { CaseExtrasProps } from "@/types/site";
import { CaseStudyChapter } from "./CaseStudyChapter";
import { CaseStudyGallery } from "./CaseStudyGallery";
import { CaseStudyMetrics } from "./CaseStudyMetrics";

/** A case study's written story: whichever of the numbers, the challenge / solution / results and the gallery it has. */
export function CaseExtras({ item, chapters }: CaseExtrasProps) {
  if (!item.metrics.length && !chapters.length && !item.gallery.length) return null;
  return (
    <div className="grid gap-[clamp(40px,5vw,72px)]">
      {item.metrics.length ? <CaseStudyMetrics metrics={item.metrics} /> : null}
      {chapters.length ? (
        <div className="border-b border-line-2">
          {chapters.map((chapter, index) => (
            <CaseStudyChapter key={chapter.title} n={String(index + 1).padStart(2, "0")} title={chapter.title} doc={chapter.doc} />
          ))}
        </div>
      ) : null}
      {item.gallery.length ? <CaseStudyGallery images={item.gallery} /> : null}
    </div>
  );
}
