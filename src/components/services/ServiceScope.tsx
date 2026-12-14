import { RevealSection } from "@/components/site/RevealSection";
import { SectionHead } from "@/components/site/SectionHead";
import type { ServiceSectionProps } from "@/types/site";

/** Service page: what the service includes, one numbered row per item. */
export function ServiceScope({ n, service }: ServiceSectionProps) {
  return (
    <RevealSection id="whats-included" className="relative section-y scroll-mt-10" aria-labelledby="scope-h">
      <div className="wrap">
        <SectionHead
          n={n}
          label="What’s included"
          titleId="scope-h"
          title={
            <>
              {service.title}, <em>end to end.</em>
            </>
          }
        >
          <p className="type-lead max-w-[30em]" data-reveal>
            {service.shortDescription} Take one piece or the whole set; it is planned with the rest of the team either way.
          </p>
        </SectionHead>
        {service.items.length ? (
          <ol className="grid grid-cols-2 gap-x-16 border-t border-line max-md:grid-cols-1">
            {service.items.map((item, i) => (
              <li key={item.title} className="grid grid-cols-[70px_minmax(0,1fr)] border-b border-line py-[clamp(28px,3vw,40px)] max-sm:grid-cols-[44px_minmax(0,1fr)]" data-reveal>
                <span className="pt-2 text-[13px] leading-none font-semibold text-accent">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h3 className="font-display text-[clamp(24px,2.2vw,32px)] leading-[1.1] font-bold tracking-[-0.035em]">{item.title}</h3>
                  <p className="mt-3 max-w-[30em] text-[15.5px] leading-[1.6] text-fg-2">{item.text}</p>
                </div>
              </li>
            ))}
          </ol>
        ) : null}
      </div>
    </RevealSection>
  );
}
