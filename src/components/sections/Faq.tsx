"use client";

import { useState } from "react";
import { Accent } from "@/components/site/Accent";
import { Eyebrow } from "@/components/site/Eyebrow";
import { useSectionReveal } from "@/hooks/useSectionReveal";
import { cn } from "@/lib/utils";
import type { SectionProps } from "@/types/page-builder";

/* The plus is two bars drawn by the toggle's pseudo-elements; the vertical one folds flat when open. */
const toggleClasses =
  "relative size-10 rounded-full shadow-[inset_0_0_0_1px_var(--line-2)] [transition:background-color_0.5s_var(--ease-out-expo),rotate_0.6s_var(--ease-out-expo)] " +
  "before:absolute before:top-1/2 before:left-1/2 before:-mt-[0.75px] before:-ml-[6.5px] before:h-[1.5px] before:w-[13px] before:bg-fg before:[transition:rotate_0.5s_var(--ease-out-expo),background-color_0.3s] " +
  "after:absolute after:top-1/2 after:left-1/2 after:-mt-[0.75px] after:-ml-[6.5px] after:h-[1.5px] after:w-[13px] after:rotate-90 after:bg-fg after:[transition:rotate_0.5s_var(--ease-out-expo),background-color_0.3s]";

export default function Faq({ n, content }: SectionProps<"faq">) {
  const root = useSectionReveal();
  const [open, setOpen] = useState(0);

  return (
    <section className="relative section-y" ref={root} aria-labelledby="faq-h">
      <div className="wrap grid grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] items-start gap-[clamp(36px,7vw,140px)] max-lg:grid-cols-1">
        <div className="sticky top-30 max-lg:static">
          <Eyebrow n={n} data-reveal>
            {content.label}
          </Eyebrow>
          <h2 className="mt-7 mb-5.5 type-h2" id="faq-h">
            <Accent text={content.title} />
          </h2>
          <p className="type-lead" data-reveal>
            {content.lead}
          </p>
        </div>
        <ol className="border-t border-line-2">
          {content.faqs.map((f, i) => {
            const isOpen = open === i;
            return (
              <li key={i} className="border-b border-line-2" data-reveal>
                <button
                  type="button"
                  className="group grid w-full grid-cols-[48px_minmax(0,1fr)_40px] items-center gap-3 py-7 text-left max-sm:grid-cols-[36px_minmax(0,1fr)_40px]"
                  aria-expanded={isOpen}
                  aria-controls={`faq-${i}`}
                  onClick={() => setOpen(isOpen ? -1 : i)}
                >
                  <span className="text-[12.5px] leading-none font-semibold text-muted">{String(i + 1).padStart(2, "0")}</span>
                  <span className="font-display text-[clamp(19px,1.6vw,24px)] leading-[1.25] font-semibold tracking-[-0.02em] transition-colors duration-300 group-hover:text-accent">
                    {f.q}
                  </span>
                  <span
                    className={cn(toggleClasses, isOpen && "rotate-180 bg-accent shadow-none before:bg-accent-ink after:rotate-0 after:bg-accent-ink")}
                    aria-hidden="true"
                  />
                </button>
                <div
                  className={cn("grid grid-rows-[0fr] transition-[grid-template-rows] duration-700 ease-out-expo", isOpen && "grid-rows-[1fr]")}
                  id={`faq-${i}`}
                  role="region"
                >
                  <div className="min-h-0 overflow-hidden">
                    <p className="px-15 pb-7.5 text-fg-2 max-sm:pr-0 max-sm:pb-6.5 max-sm:pl-9">{f.a}</p>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
