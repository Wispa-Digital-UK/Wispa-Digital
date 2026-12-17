import { Accent } from "@/components/site/Accent";
import { RevealSection } from "@/components/site/RevealSection";
import { SectionHead } from "@/components/site/SectionHead";
import type { SectionProps } from "@/types/page-builder";
import { CaseFeature } from "./CaseFeature";
import { CaseNote } from "./CaseNote";

/** The case-studies hub: one case study told in full, then a note inviting visitors to ask for more examples. */
export default function CaseIndex({ n, content }: SectionProps<"caseIndex">) {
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

        <CaseFeature client={content.client} kind={content.kind} caseTitle={content.caseTitle} tags={content.tags} caseHref={content.caseHref} />
        <CaseNote noteTitle={content.noteTitle} noteText={content.noteText} noteLabel={content.noteLabel} noteHref={content.noteHref} />
      </div>
    </RevealSection>
  );
}
