"use client";

import { useRef, type ReactNode } from "react";
import Link from "next/link";
import { Eyebrow } from "@/components/site/Eyebrow";
import { useGSAP, splitReveal, batchReveal, reducedMotion } from "@/lib/gsap";
import { createPageArt, type ArtVariant } from "@/lib/pageArt";

interface PageHeroProps {
  crumb: string;
  index: string;
  label: string;
  title: ReactNode;
  lead: string;
  art: ArtVariant;
  children?: ReactNode;
}

/** Hero for the inner pages: breadcrumb, label, big headline, lead, actions and a generative canvas for the page. */
export default function PageHero({ crumb, index, label, title, lead, art, children }: PageHeroProps) {
  const root = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useGSAP(
    () => {
      splitReveal(titleRef.current, { immediate: true, delay: 0.15 });
      batchReveal(root.current);
      const canvas = canvasRef.current!;
      const a = createPageArt(canvas, art);
      const reduce = reducedMotion();
      const ro = new ResizeObserver(() => a.resize());
      ro.observe(canvas);
      const io = new IntersectionObserver(([e]) => (e.isIntersecting && !reduce ? a.start() : a.stop()));
      io.observe(canvas);
      const move = (e: PointerEvent) => a.pointer(e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5);
      window.addEventListener("pointermove", move);
      return () => { ro.disconnect(); io.disconnect(); a.stop(); window.removeEventListener("pointermove", move); };
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      aria-labelledby="page-title"
      className="relative isolate overflow-hidden pt-[clamp(150px,18vh,200px)] pb-[clamp(70px,9vw,130px)] before:absolute before:inset-0 before:-z-2 before:bg-[radial-gradient(60%_70%_at_78%_45%,var(--glow),transparent_70%)] after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-line max-lg:pt-32.5"
    >
      <div className="wrap grid grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] items-center gap-[clamp(24px,4vw,72px)] max-lg:grid-cols-1">
        <div>
          <nav className="mb-7.5 flex gap-2.5 text-[13.5px] leading-none font-medium text-muted" aria-label="Breadcrumb" data-reveal>
            <Link href="/" className="text-fg-2 transition-colors duration-300 ease-[ease] hover:text-accent">
              Wispa
            </Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page" className="text-fg">
              {crumb}
            </span>
          </nav>
          <Eyebrow n={index} data-reveal>
            {label}
          </Eyebrow>
          <h1 ref={titleRef} id="page-title" className="type-display mt-6.5 text-[clamp(52px,6.6vw,116px)] leading-[0.96] tracking-[-0.05em] text-balance">
            {title}
          </h1>
          <p className="type-lead mt-[clamp(24px,3vh,36px)] max-w-[30em]" data-reveal>
            {lead}
          </p>
          {children && (
            <div className="mt-[clamp(30px,4vh,44px)] flex flex-wrap items-center gap-x-7.5 gap-y-4.5" data-reveal>
              {children}
            </div>
          )}
        </div>
        <div
          aria-hidden="true"
          className="relative aspect-[1/0.92] max-lg:-order-1 max-lg:-mt-5 max-lg:-mb-2.5 max-lg:aspect-5/4 max-lg:w-[min(100%,520px)] max-lg:justify-self-center"
        >
          <canvas ref={canvasRef} className="absolute -inset-[6%] h-[112%] w-[112%]" />
        </div>
      </div>
    </section>
  );
}
