"use client";

import { useRef } from "react";
import { gsap, useGSAP, batchReveal, reducedMotion } from "@/lib/gsap";
import { caseStudies } from "@/lib/content";
import CaseArt from "@/components/CaseArt";
import { TextLink } from "@/components/site/TextLink";
import { cn } from "@/lib/utils";

function Fact({ term, values }: { term: string; values: string[] }) {
  return (
    <div className="grid grid-cols-[130px_minmax(0,1fr)] gap-4 border-b border-line-2 py-3.5 max-xs:grid-cols-1 max-xs:gap-1.5">
      <dt className="text-[11.5px] leading-[1.6] font-semibold tracking-[0.16em] text-muted uppercase">{term}</dt>
      <dd className="text-[15px] text-fg">{values.join(" · ")}</dd>
    </div>
  );
}

/** Case studies page: one long chapter per engagement, the visual alternating sides. */
export default function CaseChapters() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      batchReveal(el);

      /* The video is ~1.3–2.7 MB: fetch and play it only while it is on screen. */
      const videos = Array.from(el.querySelectorAll<HTMLVideoElement>("video[data-lazy]"));
      const vio = new IntersectionObserver(
        (entries) =>
          entries.forEach(({ target, isIntersecting }) => {
            const v = target as HTMLVideoElement;
            if (isIntersecting && !reducedMotion()) v.play().catch(() => undefined);
            else v.pause();
          }),
        { rootMargin: "200px 0px" },
      );
      videos.forEach((v) => vio.observe(v));
      if (reducedMotion()) return () => vio.disconnect();
      el.querySelectorAll<HTMLElement>("[data-chapter]").forEach((c) => {
        gsap.fromTo(
          c.querySelector("[data-chapter-art]"),
          { clipPath: "inset(8% 8% 8% 8% round 40px)" },
          { clipPath: "inset(0% 0% 0% 0% round 28px)", ease: "none", scrollTrigger: { trigger: c, start: "top 95%", end: "top 35%", scrub: 0.5 } },
        );
        gsap.fromTo(
          c.querySelector("[data-chapter-number]"),
          { yPercent: 60 },
          { yPercent: -30, ease: "none", scrollTrigger: { trigger: c, start: "top bottom", end: "bottom top", scrub: true } },
        );
      });
      return () => vio.disconnect();
    },
    { scope: root },
  );

  return (
    <section className="relative section-y" ref={root} aria-label="Case studies">
      <div className="wrap grid gap-[clamp(90px,11vw,180px)]">
        {caseStudies.map((c, i) => (
          <article
            key={c.id}
            id={c.id}
            className="grid scroll-mt-[90px] grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] items-center gap-[clamp(36px,5vw,96px)] max-lg:grid-cols-1"
            aria-labelledby={`${c.id}-h`}
            data-chapter
          >
            <div
              className={cn(
                "relative aspect-[16/11.5] overflow-hidden rounded-panel bg-surface shadow-[inset_0_0_0_1px_var(--line),var(--shadow)]",
                i % 2 === 1 && "order-2 max-lg:order-none",
              )}
              data-chapter-art
            >
              {c.art === "isf" ? (
                <video
                  className="absolute inset-0 size-full object-cover"
                  data-lazy
                  muted
                  loop
                  playsInline
                  preload="none"
                  poster="/work/isf/before-poster.jpg"
                  aria-label="Interior Shop Fitters before and after slider, from the website design"
                >
                  <source src="/work/isf/before.webm" type="video/webm" />
                  <source src="/work/isf/before.mp4" type="video/mp4" />
                </video>
              ) : (
                <CaseArt kind={c.art} active />
              )}
            </div>
            <div className="relative">
              <span
                className="pointer-events-none absolute -top-[0.55em] right-0 -z-1 font-display text-[clamp(120px,13vw,220px)] leading-[0.8] font-extrabold tracking-[-0.06em] type-outline"
                data-chapter-number
                aria-hidden="true"
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="flex flex-wrap gap-x-6.5 gap-y-2.5 text-xs leading-none font-semibold tracking-[0.18em] text-muted uppercase" data-reveal>
                <span className="text-accent">{c.client}</span>
                <span>{c.kind}</span>
              </div>
              <h2
                id={`${c.id}-h`}
                className="mt-5.5 font-display text-[clamp(32px,3vw,50px)] leading-[1.04] font-bold tracking-[-0.04em] text-balance"
                data-reveal
              >
                {c.title}
              </h2>
              <p className="mt-5.5 max-w-[32em] text-fg-2" data-reveal>
                {c.text}
              </p>
              <dl className="mt-7.5 mb-8 grid border-t border-line-2" data-reveal>
                <Fact term="Scope" values={c.scope} />
                <Fact term="Departments" values={c.disciplines} />
              </dl>
              <TextLink href="/contact" label="Discuss a similar project" data-reveal />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
