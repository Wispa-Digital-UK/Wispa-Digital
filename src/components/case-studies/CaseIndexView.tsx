import { Accent } from "@/components/site/Accent";
import { RevealSection } from "@/components/site/RevealSection";
import { SectionHead } from "@/components/site/SectionHead";
import { caseFeatureLayout, caseIndexEntries } from "@/lib/case-pages";
import { cardGridClasses } from "@/lib/site-classes";
import type { CaseIndexViewProps } from "@/types/site";
import { CaseCard } from "./CaseCard";
import { CaseFeature } from "./CaseFeature";
import { CaseNote } from "./CaseNote";

/**
 * The case-studies hub: the featured case studies added in the page editor, every other published one as a card,
 * then a note inviting visitors to ask for more examples. Each opens its own case study page.
 */
export function CaseIndexView({ n, content, cases }: CaseIndexViewProps) {
  const { featured, others } = caseIndexEntries(
    cases,
    content.cases.map((item) => item.client),
  );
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

        <div className={cardGridClasses}>
          {content.cases.map((item, index) => (
            <CaseFeature key={index} item={item} study={featured[index]} layout={caseFeatureLayout(index, content.cases.length)} />
          ))}
        </div>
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
