import Link from "next/link";
import { Arrow } from "@/components/icons";
import { RevealSection } from "@/components/site/RevealSection";
import { SectionHead } from "@/components/site/SectionHead";
import { servicePath } from "@/lib/content-paths";
import { serviceNeighbours, serviceNumber } from "@/lib/service-pages";
import type { Service } from "@/types/models/content";
import type { ServiceLinksProps } from "@/types/site";
import { ServiceRelatedCard } from "./ServiceRelatedCard";

const pagerLink = "group grid gap-3 transition-colors duration-300 ease-[ease] hover:text-accent";
const pagerLabel = "type-label text-muted";
const pagerTitle = "inline-flex items-center gap-3 font-display text-[clamp(26px,2.4vw,36px)] leading-none font-bold tracking-[-0.035em] [&_svg]:size-4";

/** Service page: the services it is usually planned with, then previous / next. */
export function ServiceLinks({ n, service, services }: ServiceLinksProps) {
  const related = service.related.map((slug) => services.find((s) => s.slug === slug)).filter((s): s is Service => Boolean(s));
  const pager = serviceNeighbours(services, service.slug);

  return (
    <RevealSection className="relative section-y" aria-labelledby="slinks-h">
      <div className="wrap">
        <SectionHead
          n={n}
          label="Planned together"
          titleId="slinks-h"
          title={
            <>
              Better with <em>the rest of the team.</em>
            </>
          }
        />
        {related.length ? (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-3.5">
            {related.map((s) => (
              <ServiceRelatedCard key={s.slug} service={s} n={serviceNumber(services, s.slug)} />
            ))}
          </div>
        ) : null}
        {pager ? (
          <nav
            className="mt-[clamp(56px,6vw,80px)] grid grid-cols-3 items-end gap-6 border-t border-line pt-8 max-sm:grid-cols-1"
            aria-label="More services"
            data-reveal
          >
            <Link href={servicePath(pager.prev.slug)} rel="prev" className={`${pagerLink} justify-items-start`}>
              <small className={pagerLabel}>Previous</small>
              <b className={pagerTitle}>
                <Arrow dir="w" /> {pager.prev.title}
              </b>
            </Link>
            <Link href="/services" className={`${pagerLink} justify-items-center max-sm:justify-items-start`}>
              <small className={pagerLabel}>All services</small>
              <b className={pagerTitle}>Overview</b>
            </Link>
            <Link href={servicePath(pager.next.slug)} rel="next" className={`${pagerLink} justify-items-end max-sm:justify-items-start`}>
              <small className={pagerLabel}>Next</small>
              <b className={pagerTitle}>
                {pager.next.title} <Arrow dir="e" />
              </b>
            </Link>
          </nav>
        ) : null}
      </div>
    </RevealSection>
  );
}
