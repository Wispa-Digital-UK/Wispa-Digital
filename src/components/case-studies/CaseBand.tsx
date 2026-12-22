import { Accent } from "@/components/site/Accent";
import { RevealSection } from "@/components/site/RevealSection";
import { SectionHead } from "@/components/site/SectionHead";
import type { CaseBandProps } from "@/types/site";

/** One numbered band of a case study page: the numbered label, heading and intro, then its chapters stacked below. */
export function CaseBand({ id, n, head, children }: CaseBandProps) {
  const titleId = `${id}-h`;
  const hasHead = Boolean(head.title.trim());
  return (
    <RevealSection id={id} className="relative section-y scroll-mt-10" aria-labelledby={hasHead ? titleId : undefined} data-case-band>
      <div className="wrap">
        {hasHead ? (
          <SectionHead n={n} label={head.label || "Chapter"} titleId={titleId} title={<Accent text={head.title} />}>
            {head.lead ? (
              <p className="type-lead self-center" data-reveal>
                {head.lead}
              </p>
            ) : null}
          </SectionHead>
        ) : null}
        <div className="grid gap-[clamp(72px,8vw,136px)]">{children}</div>
      </div>
    </RevealSection>
  );
}
