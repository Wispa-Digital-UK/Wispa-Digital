"use client";

import { useRef, type ReactNode } from "react";
import { gsap, useGSAP, splitReveal, batchReveal, reducedMotion } from "@/lib/gsap";
import { SectionHead } from "@/components/site/SectionHead";

/* DRAFT descriptions: written to explain the four principles already on the site. Confirm before launch. */
const ITEMS = [
  ["Clear thinking before decoration", "We find the real problem behind the brief before anyone opens a design tool, so the work has a reason to exist."],
  ["Real work, visible early", "You see prototypes, drafts and builds from the first weeks, not a big reveal at the end."],
  ["Technology in the creative conversation", "Developers and AI specialists sit in the room from day one, so ideas are designed to be built."],
  ["Capability that stays with your team", "Systems, documentation and handover that leave your team stronger, whether or not we stay on."],
];

/** About and careers: the four working principles as large numbered rows. */
export default function Principles({ n = "03", label = "How we work", title }: { n?: string; label?: string; title: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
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
        <SectionHead n={n} label={label} titleId={`prin-h-${n}`} title={title} />
        <ol className="border-t border-line-2">
          {ITEMS.map(([t, d], i) => (
            <li
              key={t}
              className="relative grid grid-cols-[90px_minmax(0,1.1fr)_minmax(0,1fr)] items-baseline gap-[clamp(20px,3vw,56px)] border-b border-line-2 py-[clamp(28px,3.4vw,46px)] max-lg:grid-cols-1 max-lg:gap-3"
              data-principle
              data-reveal
            >
              <span
                className="absolute -top-px left-0 h-0.5 w-full origin-left bg-[linear-gradient(90deg,var(--accent),transparent_70%)]"
                data-principle-bar
                aria-hidden="true"
              />
              <span className="text-[13px] leading-none font-semibold tracking-[0.1em] text-accent">0{i + 1}</span>
              <h3 className="font-display text-[clamp(28px,2.8vw,46px)] leading-[1.05] font-bold tracking-[-0.04em]">{t}</h3>
              <p className="max-w-[30em] text-fg-2">{d}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
