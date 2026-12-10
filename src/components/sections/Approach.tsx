"use client";

import { useRef, useState } from "react";
import { Accent } from "@/components/site/Accent";
import { Eyebrow } from "@/components/site/Eyebrow";
import { useMotion } from "@/hooks/useMotion";
import { reducedMotion } from "@/lib/device";
import { cn } from "@/lib/utils";
import type { SectionProps } from "@/types/page-builder";

/** Steps open as they reach the middle of the screen; the rail fills with scroll. */
export default function Approach({ n, content }: SectionProps<"approach">) {
  const root = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const big = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLSpanElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(0);

  useMotion(
    ({ gsap, ScrollTrigger, splitReveal, batchReveal }) => {
      const el = root.current!;
      splitReveal(title.current);
      batchReveal(el);
      if (reducedMotion()) return;
      gsap.fromTo(rail.current, { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: { trigger: list.current, start: "top 60%", end: "bottom 60%", scrub: 0.6 } });
      Array.from(list.current!.children).forEach((step, i) => {
        ScrollTrigger.create({ trigger: step, start: "top 60%", end: "bottom 60%", onToggle: (self) => self.isActive && setActive(i) });
      });
      gsap.fromTo(big.current, { yPercent: 10 }, { yPercent: -10, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
    },
    { scope: root },
  );

  return (
    <section className="relative section-y" id="approach" ref={root} aria-labelledby="ap-h">
      <div className="wrap grid grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] items-start gap-[clamp(36px,6vw,110px)] max-lg:grid-cols-1">
        <div className="sticky top-30 max-lg:static">
          <Eyebrow n={n} data-reveal>
            {content.label}
          </Eyebrow>
          <h2 className="mt-7 type-h2 text-[clamp(36px,4vw,66px)]" id="ap-h" ref={title}>
            <Accent text={content.title} />
          </h2>
          <div
            className="mt-18 font-display text-[clamp(120px,16vw,260px)] leading-[0.8] font-extrabold tracking-[-0.07em] type-outline [-webkit-text-stroke-width:2.2px] max-lg:hidden"
            aria-hidden="true"
            ref={big}
          >
            0{active + 1}
          </div>
        </div>
        <div className="grid grid-cols-[2px_minmax(0,1fr)] gap-[clamp(24px,3vw,44px)]">
          <div className="rounded-[2px] bg-line" aria-hidden="true">
            <span className="block h-full origin-top rounded-[2px] bg-[linear-gradient(var(--accent),var(--accent-2))] transform-[scaleY(0)]" ref={rail} />
          </div>
          <ol className="border-t border-line-2" ref={list}>
            {content.steps.map((s, i) => {
              const on = i === active;
              return (
                <li key={i} className="border-b border-line-2" data-reveal>
                  <button
                    type="button"
                    className="grid w-full grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-4 py-[clamp(26px,3vw,40px)] text-left max-sm:grid-cols-[40px_minmax(0,1fr)]"
                    aria-expanded={on}
                    onClick={() => setActive(i)}
                  >
                    <span className={cn("text-[13px] leading-none font-semibold text-muted", on && "text-accent")}>0{i + 1}</span>
                    <h3
                      className={cn(
                        "font-display text-[clamp(34px,3.4vw,56px)] leading-none font-bold tracking-[-0.045em] text-muted transition-colors duration-500",
                        i <= active && "text-fg",
                      )}
                    >
                      {s.title}
                    </h3>
                    <i className="type-label text-[11.5px] tracking-[0.16em] text-muted not-italic max-sm:col-2">{s.time}</i>
                  </button>
                  <div className={cn("grid grid-rows-[0fr] transition-[grid-template-rows] duration-800 ease-out-expo", on && "grid-rows-[1fr]")}>
                    <div className="grid min-h-0 grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-9 overflow-hidden pl-18 max-sm:grid-cols-1 max-sm:gap-0 max-sm:pl-0">
                      <p className="pb-9 text-fg-2">{s.text}</p>
                      <ul>
                        {s.items.map((x, j) => (
                          <li key={j} className="border-b border-line py-2.5 text-[14.5px] before:mr-2.5 before:text-accent before:content-['↳']">
                            {x.text}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
