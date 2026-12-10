"use client";

import { useRef, useState } from "react";
import CaseArt from "@/components/CaseArt";
import { Accent } from "@/components/site/Accent";
import { SectionHead } from "@/components/site/SectionHead";
import { TextLink } from "@/components/site/TextLink";
import { useMotion } from "@/hooks/useMotion";
import { reducedMotion } from "@/lib/device";
import { loadedMotion } from "@/lib/motion";
import type { CaseKind } from "@/types/canvas";
import type { SectionProps } from "@/types/page-builder";
import WorkCaseButton from "./WorkCaseButton";

export default function Work({ n, content }: SectionProps<"work">) {
  const { cases, linkLabel, linkHref } = content;
  const root = useRef<HTMLElement>(null);
  const [current, setCurrent] = useState(0);
  const idx = Math.min(current, cases.length - 1); // the list can shrink while editing
  const busy = useRef(false);

  const go = (next: number) => {
    const el = root.current;
    if (!el || busy.current) return;
    const to = (next + cases.length) % cases.length;
    if (to === idx) return;
    const dir = next > idx || (idx === cases.length - 1 && to === 0 && next !== idx - 1) ? 1 : -1;
    const all = el.querySelectorAll<HTMLElement>("[data-case]");
    const out = all[idx], inn = all[to];
    const motion = loadedMotion();
    if (!motion || reducedMotion()) { setCurrent(to); return; }
    const { gsap } = motion;
    busy.current = true;
    gsap.set(inn, { zIndex: 2, visibility: "visible" });
    gsap.set(out, { zIndex: 1 });
    const tl = gsap.timeline({ onComplete: () => { gsap.set(out, { visibility: "hidden", clearProps: "clipPath" }); busy.current = false; } });
    tl.fromTo(inn, { clipPath: dir > 0 ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0%)", duration: 1.15, ease: "expo.inOut" })
      .fromTo(inn.querySelectorAll("[data-case-copy] > *"), { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1, stagger: 0.06 }, 0.45)
      .fromTo(inn.querySelector("[data-art]"), { scale: 1.12 }, { scale: 1, duration: 1.6 }, 0)
      .to(out.querySelector("[data-art]"), { xPercent: -12 * dir, duration: 1.15, ease: "expo.inOut" }, 0)
      .set(out.querySelector("[data-art]"), { xPercent: 0 });
    setCurrent(to);
  };

  useMotion(
    ({ splitReveal, batchReveal }) => {
      const el = root.current!;
      splitReveal(el.querySelector("#work-h"));
      batchReveal(el);
    },
    { scope: root },
  );

  return (
    <section className="relative section-y" id="work" ref={root} aria-labelledby="work-h">
      <div className="wrap">
        <SectionHead
          n={n}
          label={content.label}
          title={<Accent text={content.title} />}
          titleId="work-h"
          className="grid-cols-[minmax(0,1.5fr)_auto] max-md:grid-cols-[minmax(0,1.5fr)_auto] max-sm:grid-cols-1"
        >
          <div className="flex items-center gap-4 text-[13px] leading-none font-semibold text-muted tabular-nums" data-reveal>
            <WorkCaseButton label="Previous case" dir="w" onClick={() => go(idx - 1)} />
            <span aria-live="polite"><b className="text-fg">0{idx + 1}</b> / 0{cases.length}</span>
            <WorkCaseButton label="Next case" dir="e" onClick={() => go(idx + 1)} />
            {linkLabel && linkHref ? <TextLink href={linkHref} label={linkLabel} className="ml-[18px] text-[14.5px]" /> : null}
          </div>
        </SectionHead>
        <div
          className="relative grid cursor-pointer overflow-hidden rounded-panel shadow-[inset_0_0_0_1px_var(--line)]"
          data-reveal
          data-cursor="Next"
          onClick={(e) => { if (!(e.target as Element).closest("a,button")) go(idx + 1); }}
        >
          {cases.map((c, i) => (
            <article
              key={i}
              data-case
              className="grid min-h-[680px] grid-cols-[minmax(0,0.9fr)_minmax(0,1.2fr)] bg-surface [grid-area:1/1] max-lg:grid-cols-[minmax(0,1fr)]"
              aria-hidden={i !== idx}
              style={{ visibility: i === idx ? "visible" : "hidden" }}
            >
              <div data-case-copy className="flex cursor-auto flex-col p-[clamp(28px,3.4vw,56px)]">
                <div className="flex justify-between gap-4 type-label tracking-[0.18em]">
                  <span>{c.client}</span>
                  <i className="text-muted not-italic">{c.kind}</i>
                </div>
                <h3 className="mt-[clamp(40px,6vw,88px)] mb-6 font-display text-[clamp(30px,3.1vw,52px)] leading-[1.04] font-bold tracking-[-0.042em] text-balance">
                  {c.title}
                </h3>
                <p className="text-[16px] text-fg-2">{c.text}</p>
                <ul className="mt-7 mb-8 grid grid-cols-[1fr_1fr] gap-x-5 max-sm:grid-cols-[minmax(0,1fr)]">
                  {c.items.map((x, j) => (
                    <li key={j} className="border-t border-line py-3 text-[12px] leading-[1.3] font-semibold tracking-[0.08em] text-fg-2 uppercase">
                      {x.text}
                    </li>
                  ))}
                </ul>
                <TextLink href={c.ctaHref} label={c.ctaLabel} tabIndex={i === idx ? 0 : -1} className="mt-auto self-start [&_svg]:size-3.5" />
              </div>
              <div className="relative overflow-hidden max-lg:-order-1 max-lg:min-h-[420px] max-sm:min-h-[340px]">
                <CaseArt kind={c.art as CaseKind} active={i === idx} />
              </div>
            </article>
          ))}
          <div className="absolute inset-x-0 bottom-0 z-3 h-0.5 bg-line" aria-hidden="true">
            <span
              className="block h-full origin-left bg-accent transition-transform duration-1000 ease-out-expo"
              style={{ transform: `scaleX(${(idx + 1) / cases.length})` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
