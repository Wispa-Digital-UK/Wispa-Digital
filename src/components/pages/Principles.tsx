"use client";

import { useRef } from "react";
import { Accent } from "@/components/site/Accent";
import { SectionHead } from "@/components/site/SectionHead";
import { useMotion } from "@/hooks/useMotion";
import { reducedMotion } from "@/lib/device";
import { itemNumberClasses } from "@/lib/site-classes";
import type { SectionProps } from "@/types/page-builder";

/** About and careers: the working principles as large numbered rows. */
export default function Principles({ n, content }: SectionProps<"principles">) {
  const root = useRef<HTMLElement>(null);
  useMotion(
    ({ gsap, splitReveal, batchReveal }) => {
      const el = root.current!;
      splitReveal(el.querySelector("h2"));
      batchReveal(el);
      if (reducedMotion()) return;
      el.querySelectorAll<HTMLElement>("[data-principle]").forEach((row) => {
        gsap.fromTo(
          row.querySelector("[data-principle-bar]"),
          { scaleX: 0 },
          { scaleX: 1, ease: "none", scrollTrigger: { trigger: row, start: "top 85%", end: "top 45%", scrub: true } },
        );
      });
    },
    { scope: root },
  );
  return (
    <section className="relative section-y" ref={root} aria-labelledby={`prin-h-${n}`}>
      <div className="wrap">
        <SectionHead n={n} label={content.label} titleId={`prin-h-${n}`} title={<Accent text={content.title} />} />
        <ol className="border-t border-line-2">
          {content.items.map((item, i) => (
            <li
              key={i}
              className="relative grid grid-cols-[90px_minmax(0,1.1fr)_minmax(0,1fr)] items-baseline gap-[clamp(20px,3vw,56px)] border-b border-line-2 py-[clamp(28px,3.4vw,46px)] max-lg:grid-cols-1 max-lg:gap-3"
              data-principle
              data-reveal
            >
              <span
                className="absolute -top-px left-0 h-0.5 w-full origin-left bg-[linear-gradient(90deg,var(--accent),transparent_70%)]"
                data-principle-bar
                aria-hidden="true"
              />
              <span className={itemNumberClasses}>{String(i + 1).padStart(2, "0")}</span>
              <h3 className="font-display text-[clamp(28px,2.8vw,46px)] leading-[1.05] font-bold tracking-[-0.04em]">{item.title}</h3>
              <p className="max-w-[30em] text-fg-2">{item.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
