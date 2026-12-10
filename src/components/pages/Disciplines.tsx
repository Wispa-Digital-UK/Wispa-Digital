"use client";

import { Arrow } from "@/components/icons";
import { Accent } from "@/components/site/Accent";
import { SectionHead } from "@/components/site/SectionHead";
import { SiteLink } from "@/components/site/SiteLink";
import { useSectionReveal } from "@/hooks/useSectionReveal";
import { CAREERS_MAILTO } from "@/lib/contact";
import type { SectionProps } from "@/types/page-builder";

/** Careers: the disciplines we hire for. No open roles are claimed. */
export default function Disciplines({ n, content }: SectionProps<"disciplines">) {
  const root = useSectionReveal();
  return (
    <section className="relative section-y theme-dark bg-canvas text-fg" data-feature ref={root} aria-labelledby="hire-h">
      <div className="wrap">
        <SectionHead n={n} label={content.label} titleId="hire-h" title={<Accent text={content.title} />}>
          {content.intro ? (
            <p className="type-lead max-w-[30em]" data-reveal>
              {content.intro}
            </p>
          ) : null}
        </SectionHead>
        <ul className="border-t border-line-2">
          {content.items.map((d, i) => (
            <li key={i} data-reveal>
              <SiteLink
                href={d.href || `${CAREERS_MAILTO}%20%E2%80%94%20${encodeURIComponent(d.name)}`}
                className="group grid grid-cols-[70px_minmax(0,0.8fr)_minmax(0,1fr)_48px] items-center gap-5 border-b border-line-2 py-[clamp(22px,2.6vw,34px)] transition-[padding] duration-600 ease-out-expo hover:pl-3.5 max-lg:grid-cols-[44px_minmax(0,1fr)_44px]"
              >
                <small className="text-[12.5px] leading-none font-semibold tracking-[0.1em] text-accent">{String(i + 1).padStart(2, "0")}</small>
                <b className="font-display text-[clamp(30px,3.4vw,56px)] leading-none font-bold tracking-[-0.045em]">{d.name}</b>
                <span className="text-fg-2 max-lg:col-2 max-lg:row-2">{d.roles}</span>
                <i className="grid size-12 place-items-center rounded-full shadow-[inset_0_0_0_1px_var(--line-2)] [transition:background-color_0.4s,color_0.4s,rotate_0.6s_var(--ease-out-expo)] group-hover:rotate-45 group-hover:bg-accent group-hover:text-accent-ink [&_svg]:size-3.5">
                  <Arrow />
                </i>
              </SiteLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
