import { Eyebrow } from "@/components/site/Eyebrow";
import { RevealSection } from "@/components/site/RevealSection";
import { TextLink } from "@/components/site/TextLink";
import type { CaseNextProps } from "@/types/site";
import { CaseCard } from "./CaseCard";

/** The foot of a case study: the next one, so the reader always has somewhere to go. */
export function CaseNext({ n, item }: CaseNextProps) {
  return (
    <RevealSection className="relative section-y" aria-labelledby="cnext-h" split={false}>
      <div className="wrap">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <Eyebrow n={n} id="cnext-h" data-reveal>
            Next case study
          </Eyebrow>
          <div data-reveal>
            <TextLink href="/case-studies" label="All case studies" />
          </div>
        </div>
        <CaseCard item={item} wide />
      </div>
    </RevealSection>
  );
}
