import { Accent } from "@/components/site/Accent";
import { RevealSection } from "@/components/site/RevealSection";
import { SectionHead } from "@/components/site/SectionHead";
import { caseStudyPath } from "@/lib/content-paths";
import { caseIndexEntries } from "@/lib/case-pages";
import type { CaseIndexViewProps } from "@/types/site";
import { CaseCard } from "./CaseCard";
import { CaseFeature } from "./CaseFeature";
import { CaseNote } from "./CaseNote";

/**
 * The case-studies hub: one case study told in full, every other published one as a card, then a note inviting
 * visitors to ask for more examples. The featured card opens its own case study once that is published, and the
 * section's "Case link" until then; each card opens its own page.
 */
export function CaseIndexView({ n, content, cases }: CaseIndexViewProps) {
  const { featured, others } = caseIndexEntries(cases, content.client);
  return (
    <RevealSection id="case-studies" className="relative section-y" aria-labelledby="cindex-h">
      <div className="wrap">
        <SectionHead
          n={n}
          label={content.label}
          titleId="cindex-h"
          title={<Accent text={content.title} />}
          className="mb-[clamp(48px,5vw,76px)] grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]"
        >
          {content.lead ? (
            <p className="type-lead" data-reveal>
              {content.lead}
            </p>
          ) : null}
        </SectionHead>

        <CaseFeature
          client={content.client}
          kind={content.kind}
          caseTitle={content.caseTitle}
          tags={content.tags}
          caseHref={featured ? caseStudyPath(featured.slug) : content.caseHref}
        />
        {others.length ? (
          <div className="mt-[clamp(16px,2vw,28px)] grid grid-cols-2 gap-[clamp(16px,2vw,28px)] max-sm:grid-cols-1">
            {others.map((item) => (
              <CaseCard key={item.id} item={item} />
            ))}
          </div>
        ) : null}
        <CaseNote noteTitle={content.noteTitle} noteText={content.noteText} noteLabel={content.noteLabel} noteHref={content.noteHref} />
      </div>
    </RevealSection>
  );
}
