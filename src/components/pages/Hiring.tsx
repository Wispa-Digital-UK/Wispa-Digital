"use client";

import { useRef } from "react";
import { Accent } from "@/components/site/Accent";
import { SectionHead } from "@/components/site/SectionHead";
import { useMotion } from "@/hooks/useMotion";
import { reducedMotion } from "@/lib/device";
import type { SectionProps } from "@/types/page-builder";

/** Careers: how applying works, as a four-step line that draws itself. */
export default function Hiring({ n, content }: SectionProps<"hiring">) {
  const root = useRef<HTMLElement>(null);
  const steps = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLElement>(null);
  useMotion(
    ({ gsap, splitReveal, batchReveal }) => {
      const el = root.current!;
      splitReveal(el.querySelector("h2"));
      batchReveal(el);
      if (reducedMotion()) return;
      gsap.fromTo(
        progress.current,
        { scaleX: 0 },
        { scaleX: 1, ease: "none", scrollTrigger: { trigger: steps.current, start: "top 80%", end: "bottom 55%", scrub: true } },
      );
    },
    { scope: root },
  );
  return (
    <section className="relative section-y" id="hiring" ref={root} aria-labelledby="steps-h">
      <div className="wrap">
        <SectionHead n={n} label={content.label} titleId="steps-h" title={<Accent text={content.title} />} />
        <div className="relative" ref={steps}>
          <div className="absolute inset-x-0 top-[23px] h-0.5 bg-line max-lg:hidden" aria-hidden="true">
            <i className="block h-full origin-left bg-accent" ref={progress} />
          </div>
          <ol className="relative grid grid-cols-4 gap-7 max-lg:grid-cols-2 max-lg:gap-x-6 max-lg:gap-y-10 max-xs:grid-cols-1">
            {content.steps.map((s, i) => (
              <li key={i} data-reveal>
                <span className="grid size-12 place-items-center rounded-full bg-canvas text-sm leading-none font-bold text-accent shadow-[inset_0_0_0_2px_var(--accent)]">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-6.5 font-display text-[clamp(24px,2vw,32px)] leading-[1.1] font-bold tracking-[-0.03em]">{s.title}</h3>
                <p className="mt-3 text-[15.5px] text-fg-2">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
