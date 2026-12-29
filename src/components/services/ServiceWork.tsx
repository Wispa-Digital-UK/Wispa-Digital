import { CaseCard } from "@/components/case-studies/CaseCard";
import { ButtonLink } from "@/components/site/ButtonLink";
import { EmptyState } from "@/components/site/EmptyState";
import { RevealSection } from "@/components/site/RevealSection";
import { SectionHead } from "@/components/site/SectionHead";
import { TextLink } from "@/components/site/TextLink";
import { cardGridClasses } from "@/lib/site-classes";
import type { ServiceWorkProps } from "@/types/site";

/** Service page: the case studies tagged with this service, or an honest empty state. */
export function ServiceWork({ n, service, cases }: ServiceWorkProps) {
  return (
    <RevealSection className="relative section-y" aria-labelledby="swork-h">
      <div className="wrap">
        <SectionHead
          n={n}
          label="Selected work"
          titleId="swork-h"
          title={
            cases.length ? (
              <>
                Where {service.title} <em>did the work.</em>
              </>
            ) : (
              <>
                Case studies, <em>on the way.</em>
              </>
            )
          }
        >
          {cases.length ? (
            <div data-reveal>
              <TextLink href="/case-studies" label="All case studies" />
            </div>
          ) : null}
        </SectionHead>
        {cases.length ? (
          <div className={cardGridClasses}>
            {cases.map((item) => (
              <CaseCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <EmptyState
            title={`No ${service.title} case study published yet.`}
            text="Ask us for relevant examples, or browse the published case studies to see how the departments work together."
          >
            <ButtonLink href="/contact" label="Ask for examples" size="sm" />
            <TextLink href="/case-studies" label="All case studies" />
          </EmptyState>
        )}
      </div>
    </RevealSection>
  );
}
