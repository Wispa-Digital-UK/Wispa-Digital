"use client";

import Link from "next/link";
import { useState } from "react";
import { Arrow } from "@/components/icons";
import { caseStudyPath } from "@/lib/content-paths";
import { cn } from "@/lib/utils";
import type { CaseCardProps } from "@/types/site";
import { CaseMedia } from "./CaseMedia";

/** A case study as a card linking to its page. Its artwork animates while the card is hovered or focused. */
export function CaseCard({ item, wide = false }: CaseCardProps) {
  const Heading = wide ? "h2" : "h3";
  const [active, setActive] = useState(false);
  const on = () => setActive(true);
  const off = () => setActive(false);

  return (
    <article className="min-w-0 scroll-mt-[110px]" data-reveal>
      <Link
        href={caseStudyPath(item.slug)}
        className={cn(
          "group relative grid h-full overflow-hidden rounded-[26px] bg-surface shadow-[inset_0_0_0_1px_var(--line),var(--shadow)] transition-[translate,box-shadow] duration-700 ease-out-expo hover:-translate-y-1.5 hover:shadow-[inset_0_0_0_1px_var(--accent),var(--shadow)] focus-visible:-translate-y-1.5 focus-visible:shadow-[inset_0_0_0_1px_var(--accent),var(--shadow)]",
          wide && "grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] max-lg:grid-cols-1",
        )}
        onPointerEnter={on}
        onPointerLeave={off}
        onFocus={on}
        onBlur={off}
      >
        <div className={cn("relative overflow-hidden bg-[#06101d]", wide ? "min-h-80 max-lg:aspect-[16/10] max-lg:min-h-0" : "aspect-[16/10]")}>
          <CaseMedia item={item} active={active} />
        </div>
        <div className={cn("grid gap-3.5 p-[clamp(22px,2.4vw,32px)] pr-19", wide ? "content-center" : "content-start")}>
          <p className="flex flex-wrap gap-x-5 gap-y-2 text-[11.5px] leading-[1.3] font-semibold tracking-[0.16em] text-muted uppercase">
            <span className="text-accent">{item.clientName}</span>
            {item.engagement ? <span>{item.engagement}</span> : null}
          </p>
          <Heading
            className={cn(
              "font-display font-bold tracking-[-0.03em] text-balance",
              wide ? "text-[clamp(28px,2.8vw,46px)] leading-[1.08]" : "text-[clamp(22px,1.9vw,30px)] leading-[1.12]",
            )}
          >
            {item.title}
          </Heading>
          {item.tags.length ? (
            <ul className="flex flex-wrap gap-1.5" aria-label="Departments">
              {item.tags.map((tag) => (
                <li key={tag} className="inline-flex h-6.5 items-center rounded-full bg-surface-2 px-2.5 text-[12.5px] text-fg-2">
                  {tag}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <i
          className="absolute right-[clamp(20px,2.2vw,28px)] bottom-[clamp(22px,2.4vw,32px)] grid size-11 place-items-center rounded-full shadow-[inset_0_0_0_1px_var(--line-2)] transition-[background-color,color,rotate] duration-600 ease-out-expo group-hover:rotate-45 group-hover:bg-accent group-hover:text-accent-ink group-focus-visible:rotate-45 group-focus-visible:bg-accent group-focus-visible:text-accent-ink [&_svg]:size-3.5"
          aria-hidden="true"
        >
          <Arrow />
        </i>
      </Link>
    </article>
  );
}
