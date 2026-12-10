"use client";

import Link from "next/link";
import { Arrow } from "@/components/icons";
import { Accent } from "@/components/site/Accent";
import { SectionHead } from "@/components/site/SectionHead";
import { useSectionReveal } from "@/hooks/useSectionReveal";
import { cn } from "@/lib/utils";
import type { SectionProps } from "@/types/page-builder";

const clientRow =
  "grid grid-cols-[minmax(0,1fr)_auto_44px] items-center gap-6 border-b border-line-2 py-[clamp(20px,2.4vw,32px)] max-lg:grid-cols-[minmax(0,1fr)_44px]";
const clientName = "font-display text-[clamp(34px,4.6vw,78px)] leading-none font-bold tracking-[-0.05em]";
const clientWork =
  "text-right text-[12.5px] leading-none font-semibold tracking-[0.16em] text-muted uppercase max-lg:col-1 max-lg:row-2 max-lg:text-left";

/** About: the clients, as large type with what we do for each. */
export default function Clients({ n, content }: SectionProps<"clients">) {
  const root = useSectionReveal();
  return (
    <section className="relative section-y" ref={root} aria-labelledby="clients-h">
      <div className="wrap">
        <SectionHead n={n} label={content.label} titleId="clients-h" title={<Accent text={content.title} />} />
        <ul className="border-t border-line-2">
          {content.items.map(({ name, work, href }, i) => (
            <li key={i} data-reveal>
              {href ? (
                <Link href={href} className={cn(clientRow, "group")}>
                  <b
                    className={cn(
                      clientName,
                      "[transition:color_0.4s,translate_0.7s_var(--ease-out-expo)] group-hover:translate-x-2.5 group-hover:text-accent",
                    )}
                  >
                    {name}
                  </b>
                  <span className={clientWork}>{work}</span>
                  <i className="grid size-11 place-items-center rounded-full shadow-[inset_0_0_0_1px_var(--line-2)] transition-colors duration-400 group-hover:bg-accent group-hover:text-accent-ink [&_svg]:size-3.5">
                    <Arrow />
                  </i>
                </Link>
              ) : (
                <div className={clientRow}>
                  <b className={cn(clientName, "text-fg-2")}>{name}</b>
                  <span className={clientWork}>{work}</span>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
