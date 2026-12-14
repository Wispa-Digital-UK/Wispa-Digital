import type { CaseExtrasProps } from "@/types/site";
import { CaseStudyChapter } from "./CaseStudyChapter";
import { CaseStudyGallery } from "./CaseStudyGallery";
import { CaseStudyMetrics } from "./CaseStudyMetrics";

/** Under the scope of work, whichever of the numbers, the written story and the gallery the case study has. */
export function CaseExtras({ item, chapters }: CaseExtrasProps) {
  if (!item.metrics.length && !chapters.length && !item.gallery.length) return null;
  return (
    <div className="wrap mt-[clamp(64px,8vw,120px)] grid gap-[clamp(40px,5vw,72px)]">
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
