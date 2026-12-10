"use client";

import Link from "next/link";
import { Arrow } from "@/components/icons";
import { Accent } from "@/components/site/Accent";
import { SectionHead } from "@/components/site/SectionHead";
import { useSectionReveal } from "@/hooks/useSectionReveal";
import type { SectionProps } from "@/types/page-builder";

/** About: the five departments as a compact row of links into the services page. */
export default function DeptStrip({ n, content }: SectionProps<"deptStrip">) {
  const root = useSectionReveal();
  return (
    <section className="relative section-y" ref={root} aria-labelledby="dstrip-h">
      <div className="wrap">
        <SectionHead n={n} label={content.label} titleId="dstrip-h" title={<Accent text={content.title} />} />
        <div className="grid grid-cols-5 gap-3.5 max-lg:grid-cols-2 max-xs:grid-cols-1">
          {content.items.map((d, i) => (
            <Link
              key={i}
              href={d.href}
              className="group relative flex min-h-[260px] flex-col gap-2.5 rounded-[22px] bg-surface px-6 py-6.5 shadow-[inset_0_0_0_1px_var(--line),var(--shadow)] [transition:transform_0.7s_var(--ease-out-expo),box-shadow_0.4s] hover:shadow-[inset_0_0_0_1px_var(--accent),var(--shadow)] hover:transform-[translateY(-6px)] max-lg:min-h-[200px]"
              data-reveal
            >
              <small className="text-xs leading-none font-semibold tracking-[0.1em] text-accent">{String(i + 1).padStart(2, "0")}</small>
              <b className="mt-auto font-display text-[30px] leading-none font-bold tracking-[-0.04em]">{d.name}</b>
              <span className="text-[14.5px] leading-[1.45] text-fg-2">{d.line}</span>
              <i className="absolute top-5 right-5 grid size-9 place-items-center rounded-full shadow-[inset_0_0_0_1px_var(--line-2)] [transition:background-color_0.4s,color_0.4s,rotate_0.6s_var(--ease-out-expo)] group-hover:rotate-45 group-hover:bg-accent group-hover:text-accent-ink [&_svg]:size-[13px]">
                <Arrow />
              </i>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
