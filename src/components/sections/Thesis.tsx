"use client";

import { useRef } from "react";
import { gsap, SplitText, useGSAP, reducedMotion, batchReveal } from "@/lib/gsap";
import { Eyebrow } from "@/components/site/Eyebrow";

/** Statement that lights up word by word as you scroll, with a seal that turns with you. */
export default function Thesis({ n = "02" }: { n?: string }) {
  const root = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLHeadingElement>(null);
  const ringRef = useRef<SVGSVGElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      batchReveal(el);
      if (reducedMotion()) return;
      const text = textRef.current!;
      const split = SplitText.create(text, { type: "words" });
      gsap.fromTo(split.words, { opacity: 0.14 }, {
        opacity: 1, ease: "none", stagger: 0.1,
        scrollTrigger: { trigger: text, start: "top 78%", end: "bottom 42%", scrub: 0.6 },
      });
      gsap.to(ringRef.current, { rotate: 360, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: 1 } });
      return () => split.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} className="relative section-y" aria-labelledby="thesis-h">
      <div className="wrap grid grid-cols-[minmax(170px,0.9fr)_minmax(0,3fr)_minmax(250px,1.25fr)] items-start gap-12 max-xl:grid-cols-[minmax(0,1fr)_minmax(140px,auto)] max-sm:grid-cols-1">
        <Eyebrow n={n} className="max-xl:col-span-full" data-reveal>
          What makes Wispa different
        </Eyebrow>
        <div>
          <h2 ref={textRef} id="thesis-h" className="font-display text-[clamp(34px,4.1vw,66px)] leading-[1.06] font-bold tracking-[-0.04em] text-balance">
            The digital world doesn’t need another agency producing disconnected deliverables. It needs a team that can see the whole system.
          </h2>
          <p className="mt-10 max-w-[36em] type-lead" data-reveal>
            What the brand promises, what the product delivers, how technology enables it and where intelligence creates leverage. We work across all four at once.
          </p>
        </div>
        <div
          aria-hidden="true"
          className="relative -mt-3 aspect-square w-[clamp(220px,21vw,310px)] justify-self-end before:absolute before:inset-[14%] before:animate-seal-glow before:rounded-full before:bg-[radial-gradient(circle,var(--glow),transparent_70%)] before:blur-[14px] max-sm:mt-2 max-sm:w-[200px] max-sm:justify-self-start"
          data-reveal
        >
          <svg ref={ringRef} viewBox="0 0 200 200" className="absolute inset-0 size-full overflow-visible">
            <defs><path id="seal-path" d="M100,100 m-84,0 a84,84 0 1,1 168,0 a84,84 0 1,1 -168,0" /></defs>
            {/* textLength fits the phrase to the full circumference, so the loop closes evenly */}
            <text textLength="526" lengthAdjust="spacing" className="fill-fg-2 font-sans text-[11px] font-semibold">
              <textPath href="#seal-path" textLength="526" lengthAdjust="spacing">STRATEGY · DESIGN · TECHNOLOGY · AI · ONE TEAM ·</textPath>
            </text>
          </svg>
          <svg viewBox="0 0 200 200" className="absolute inset-0 size-full animate-[turn_50s_linear_infinite_reverse] overflow-visible">
            <circle cx="100" cy="100" r="68" className="fill-none stroke-line-2 stroke-1 [stroke-dasharray:1.2_6]" />
          </svg>
          <span className="absolute inset-[31%] grid place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,var(--surface-2),var(--bg)_80%)] text-accent shadow-[inset_0_0_0_1px_var(--line-2),0_0_60px_-10px_var(--glow)]">
            <svg viewBox="0 0 40 30" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="3.2" className="w-[48%] overflow-visible">
              <path d="M15.5 21.5a6.5 6.5 0 0 1 9 0" className="animate-transmit opacity-[0.18]" />
              <path d="M9.5 15.5a15 15 0 0 1 21 0" className="animate-transmit opacity-[0.18] [animation-delay:0.22s]" />
              <path d="M3 9.5a24 24 0 0 1 34 0" className="animate-transmit opacity-[0.18] [animation-delay:0.44s]" />
              <circle cx="20" cy="26.5" r="2" fill="currentColor" stroke="none" />
            </svg>
          </span>
        </div>
      </div>
    </section>
  );
}
