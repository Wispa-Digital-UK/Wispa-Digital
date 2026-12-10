"use client";

import { useRef } from "react";
import { Accent } from "@/components/site/Accent";
import { Eyebrow } from "@/components/site/Eyebrow";
import { useMotion } from "@/hooks/useMotion";
import { reducedMotion } from "@/lib/device";
import { trackSpotlight } from "@/lib/pointer";
import type { SectionProps } from "@/types/page-builder";
import type { DeliverableKind } from "@/types/sections";
import DeliverableScene from "./deliverables/DeliverableScene";

/** Pinned on desktop: vertical scroll drives the rail sideways. Swipe rail on touch. */
export default function Deliverables({ n, content }: SectionProps<"deliverables">) {
  const root = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const railRef = useRef<HTMLDivElement>(null);

  useMotion(
    ({ gsap, splitReveal }) => {
      const el = root.current!;
      splitReveal(titleRef.current);
      /* Scenes only animate while the section is on screen */
      const io = new IntersectionObserver(([e]) => el.toggleAttribute("data-live", e.isIntersecting));
      io.observe(el);
      if (reducedMotion()) return () => io.disconnect();
      const pin = pinRef.current!;
      const rail = railRef.current!;
      const cards = el.querySelectorAll<HTMLElement>("[data-card]");
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1001px)", () => {
        const dist = () => rail.scrollWidth - window.innerWidth + parseFloat(getComputedStyle(rail).paddingLeft);
        const tween = gsap.to(rail, {
          x: () => -dist(), ease: "none",
          scrollTrigger: { trigger: pin, start: "top top", end: () => `+=${dist()}`, pin: true, scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1 },
        });
        cards.forEach((c) => {
          const st = { trigger: c, containerAnimation: tween, start: "left 100%", end: "left 55%", scrub: true };
          gsap.fromTo(c, { y: 70, rotate: 2.5 }, { y: 0, rotate: 0, ease: "none", scrollTrigger: st });
          gsap.fromTo(c.querySelector("[data-stage]"), { clipPath: "inset(18% 12% 18% 12% round 40px)" }, { clipPath: "inset(0% 0% 0% 0% round 18px)", ease: "none", scrollTrigger: st });
          gsap.fromTo(c.querySelector("[data-scene]"), { scale: 1.12 }, { scale: 1, ease: "none", scrollTrigger: st });
        });
        gsap.to(countRef.current, { scaleX: 1, ease: "none", scrollTrigger: { trigger: pin, start: "top top", end: () => `+=${dist()}`, scrub: true } });
      });
      /* Spotlight that follows the pointer across each card */
      const offs = Array.from(cards, (c) => trackSpotlight(c.querySelector<HTMLElement>("[data-spotlight]")!));
      return () => { io.disconnect(); mm.revert(); offs.forEach((f) => f()); };
    },
    { scope: root },
  );

  return (
    <section className="relative border-y border-line [--play:paused] data-live:[--play:running]" ref={root} aria-labelledby="dl-h">
      <div
        ref={pinRef}
        className="flex min-h-svh flex-col justify-center gap-[clamp(36px,5vh,64px)] overflow-hidden pt-[clamp(90px,10vh,120px)] pb-14 max-lg:min-h-0 max-lg:py-24"
      >
        <div className="wrap grid grid-cols-[minmax(0,1fr)_minmax(0,2.6fr)] items-end gap-x-12 gap-y-4 max-lg:grid-cols-[minmax(0,1fr)]">
          <Eyebrow n={n} className="row-1">
            {content.label}
          </Eyebrow>
          <h2 ref={titleRef} className="type-h2 col-2 row-[1/span_2] max-lg:col-1 max-lg:row-auto" id="dl-h">
            <Accent text={content.title} />
          </h2>
          <div className="col-1 h-0.5 w-[140px] bg-line-2 max-lg:hidden" aria-hidden="true">
            <span ref={countRef} className="block h-full origin-left bg-accent [transform:scaleX(0)]" />
          </div>
        </div>
        <div
          ref={railRef}
          className="flex w-max gap-[18px] pr-(--gut) pl-[max(var(--gut),calc((100vw_-_var(--max))/2))] will-change-transform max-lg:w-auto max-lg:snap-x max-lg:snap-mandatory max-lg:overflow-x-auto max-lg:pb-3 max-lg:[scrollbar-width:none] max-lg:[&::-webkit-scrollbar]:hidden"
        >
          {content.cards.map((d, i) => (
            <article key={i} data-card className="w-[clamp(340px,33vw,500px)] flex-none max-lg:w-[min(84vw,400px)] max-lg:snap-start">
              <div
                data-spotlight
                className="relative isolate flex h-[clamp(520px,68vh,660px)] flex-col overflow-hidden rounded-panel bg-[linear-gradient(170deg,var(--surface-2),var(--surface)_55%)] p-3 theme-dark text-fg shadow-[inset_0_0_0_1px_var(--line)] transition-shadow duration-500 ease-[ease] [--mx:50%] [--my:0%] before:absolute before:inset-0 before:-z-1 before:bg-[radial-gradient(380px_circle_at_var(--mx)_var(--my),rgb(92_227_223/0.14),transparent_65%)] before:opacity-0 before:transition-opacity before:duration-500 before:ease-[ease] hover:shadow-[inset_0_0_0_1px_var(--line-2)] hover:before:opacity-100 max-lg:h-[540px]"
              >
                <div
                  data-stage
                  className="relative min-h-0 flex-1 overflow-hidden rounded-[18px] bg-[#070f19] bg-[radial-gradient(70%_70%_at_50%_45%,rgb(25_195_204/0.16),transparent_70%),linear-gradient(rgb(92_227_223/0.045)_1px,transparent_1px),linear-gradient(90deg,rgb(92_227_223/0.045)_1px,transparent_1px)] [background-size:auto,28px_28px,28px_28px] shadow-[inset_0_0_0_1px_var(--line)] [container-type:size]"
                  aria-hidden="true"
                >
                  <DeliverableScene kind={d.scene as DeliverableKind} />
                </div>
                <div className="px-3.5 pt-6 pb-3.5">
                  <div className="flex justify-between type-label tracking-[0.18em] text-muted">
                    <span className="text-accent">0{i + 1}</span>
                    <span>{d.tag}</span>
                  </div>
                  <h3 className="mt-[18px] font-display text-[clamp(26px,2.2vw,36px)] leading-[1.02] font-bold tracking-[-0.04em]">{d.title}</h3>
                  <p className="mt-3 max-w-[26em] text-[15px] leading-normal text-fg-2">{d.text}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
