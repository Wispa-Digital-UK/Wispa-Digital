import { ButtonLink } from "@/components/site/ButtonLink";
import { Eyebrow } from "@/components/site/Eyebrow";
import { RevealSection } from "@/components/site/RevealSection";
import type { CaseDeliverablesProps } from "@/types/site";
import { CaseDepartmentTags } from "./CaseDepartmentTags";
import { CaseNumberedList } from "./CaseNumberedList";

/** "What we made": the heading, departments and call to action held beside the numbered deliverables. */
export function CaseDeliverables({ n, item, departments }: CaseDeliverablesProps) {
  return (
    <RevealSection id="deliverables" className="relative section-y scroll-mt-10" aria-labelledby="cdeliver-h" data-case-band>
      <div className="wrap grid grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] items-start gap-[clamp(40px,6vw,120px)] max-lg:grid-cols-1">
        <div className="sticky top-30 grid justify-items-start gap-[clamp(22px,2.4vw,36px)] max-lg:static">
          <Eyebrow n={n} data-reveal>
            Deliverables
          </Eyebrow>
          <h2 className="type-h2" id="cdeliver-h">
            What we <em>made.</em>
          </h2>
          {departments.length ? (
            <div className="grid gap-3" data-reveal>
              <p className="type-label text-muted">Departments</p>
              <CaseDepartmentTags departments={departments} />
            </div>
          ) : null}
          <div data-reveal>
            <ButtonLink href="/contact" label={item.ctaLabel || "Start a project"} />
          </div>
        </div>
        <CaseNumberedList items={item.scope} size="lg" columns={1} label="Deliverables" />
      </div>
    </RevealSection>
  );
}
