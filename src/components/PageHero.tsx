"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Accent } from "@/components/site/Accent";
import { ButtonLink } from "@/components/site/ButtonLink";
import { Eyebrow } from "@/components/site/Eyebrow";
import { TextLink } from "@/components/site/TextLink";
import { reducedMotion } from "@/lib/device";
import { introDelay } from "@/lib/intro";
import { createPageArt } from "@/lib/pageArt";
import { cn } from "@/lib/utils";
import type { ArtVariant } from "@/types/canvas";
import type { PageHeroProps } from "@/types/site";

const crumbLink = "text-fg-2 transition-colors duration-300 ease-[ease] hover:text-accent";

/** Hero for the inner pages: breadcrumb, label, big headline, lead, actions and a generative canvas for the page
    (or a given visual, such as a case study's artwork). The entrance is CSS, so the headline needs no script to appear. */
export default function PageHero({ content, parent, index = "00", visual, compact = false }: PageHeroProps) {
  const { crumb, label, title, lead, primaryLabel, primaryHref, secondaryLabel, secondaryHref } = content;
  const art = content.art as ArtVariant;
  const primary = primaryLabel && primaryHref;
  const secondary = secondaryLabel && secondaryHref;
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = createPageArt(canvas, art);
    const reduce = reducedMotion();
    const ro = new ResizeObserver(() => a.resize());
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => (e.isIntersecting && !reduce ? a.start() : a.stop()));
    io.observe(canvas);
    const move = (e: PointerEvent) => a.pointer(e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5);
    window.addEventListener("pointermove", move);
    return () => { ro.disconnect(); io.disconnect(); a.stop(); window.removeEventListener("pointermove", move); };
  }, [art]);

  return (
    <section
      aria-labelledby="page-title"
      className="relative isolate overflow-hidden pt-[clamp(150px,18vh,200px)] pb-[clamp(70px,9vw,130px)] before:absolute before:inset-0 before:-z-2 before:bg-[radial-gradient(60%_70%_at_78%_45%,var(--glow),transparent_70%)] after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-line max-lg:pt-32.5"
    >
      <div className="wrap grid grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] items-center gap-[clamp(24px,4vw,72px)] max-lg:grid-cols-1">
        <div>
          <nav className="mb-7.5 flex animate-lift gap-2.5 text-[13.5px] leading-none font-medium text-muted" aria-label="Breadcrumb">
            <Link href="/" className={crumbLink}>
              Wispa
            </Link>
            <span aria-hidden="true">/</span>
            {parent ? (
              <>
                <Link href={parent.href} className={crumbLink}>
                  {parent.label}
                </Link>
                <span aria-hidden="true">/</span>
              </>
            ) : null}
            <span aria-current="page" className="text-fg">
              {crumb}
            </span>
          </nav>
          <Eyebrow n={index} className="animate-lift" style={introDelay(0.05)}>
            {label}
          </Eyebrow>
          <h1
            id="page-title"
            className={cn(
              "type-display mt-6.5 -mb-[0.14em] overflow-y-clip pb-[0.14em] text-balance",
              compact ? "text-[clamp(38px,4.4vw,74px)] leading-[1.02] tracking-[-0.045em]" : "text-[clamp(52px,6.6vw,116px)] leading-[0.96] tracking-[-0.05em]",
            )}
          >
            <span className="block origin-bottom-left animate-rise" style={introDelay(0.1)}>
              <Accent text={title} />
            </span>
          </h1>
          <p className="type-lead mt-[clamp(24px,3vh,36px)] max-w-[30em] animate-lift" style={introDelay(0.2)}>
            {lead}
          </p>
          {primary || secondary ? (
            <div className="mt-[clamp(30px,4vh,44px)] flex animate-lift flex-wrap items-center gap-x-7.5 gap-y-4.5" style={introDelay(0.28)}>
              {primary ? <ButtonLink href={primaryHref} label={primaryLabel} /> : null}
              {secondary ? <TextLink href={secondaryHref} label={secondaryLabel} arrow={secondaryHref.startsWith("#") ? "s" : "ne"} /> : null}
            </div>
          ) : null}
        </div>
        {visual ? (
          <div
            className="relative aspect-[16/12] animate-lift overflow-hidden rounded-panel bg-surface shadow-[inset_0_0_0_1px_var(--line),var(--shadow)] max-lg:-order-1 max-lg:mb-2 max-lg:aspect-[16/11] max-lg:w-full max-lg:max-w-[640px] max-lg:justify-self-start"
            style={introDelay(0.15)}
          >
            {visual}
          </div>
        ) : (
          <div
            aria-hidden="true"
            className="relative aspect-[1/0.92] max-lg:-order-1 max-lg:-mt-5 max-lg:-mb-2.5 max-lg:aspect-5/4 max-lg:w-[min(100%,520px)] max-lg:justify-self-center"
          >
            <canvas ref={canvasRef} className="absolute -inset-[6%] h-[112%] w-[112%]" />
          </div>
        )}
      </div>
    </section>
  );
}
