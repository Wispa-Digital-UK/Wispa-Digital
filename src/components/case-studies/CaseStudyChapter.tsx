import { RichText } from "@/components/site/RichText";
import type { CaseStudyChapterProps } from "@/types/site";

/** One part of the story (challenge, solution, results): a numbered heading beside its text. */
export function CaseStudyChapter({ n, title, doc }: CaseStudyChapterProps) {
  return (
    <div className="grid grid-cols-[minmax(240px,0.36fr)_minmax(0,1fr)] gap-x-[clamp(32px,6vw,110px)] gap-y-6 border-t border-line-2 py-[clamp(36px,4.5vw,64px)] max-lg:grid-cols-1" data-reveal>
      <h3 className="sticky top-30 flex items-baseline gap-4 self-start font-display text-[clamp(26px,2.4vw,36px)] leading-[1.05] font-bold tracking-[-0.03em] max-lg:static">
        <span className="text-sm font-semibold tracking-[0.08em] text-accent">{n}</span>
        {title}
      </h3>
      <div className="max-w-[720px]">
        <RichText doc={doc} />
      </div>
    </div>
  );
}
