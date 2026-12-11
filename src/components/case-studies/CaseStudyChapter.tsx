import { RichText } from "@/components/site/RichText";
import type { CaseStudyChapterProps } from "@/types/site";

/** One part of the story (challenge, solution, results): a numbered heading beside its text. */
export function CaseStudyChapter({ n, title, doc }: CaseStudyChapterProps) {
  return (
    <section className="grid gap-x-16 gap-y-6 border-t border-line py-[clamp(36px,4.5vw,64px)] lg:grid-cols-[260px_minmax(0,1fr)]">
      <h2 className="flex items-baseline gap-4 font-display text-[clamp(26px,2.4vw,36px)] leading-[1.05] font-bold tracking-[-0.03em] lg:sticky lg:top-32 lg:self-start">
        <span className="text-sm font-semibold tracking-[0.08em] text-accent">{n}</span>
        {title}
      </h2>
      <div className="max-w-[720px]">
        <RichText doc={doc} />
      </div>
    </section>
  );
}
