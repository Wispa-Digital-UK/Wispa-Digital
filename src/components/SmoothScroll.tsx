"use client";

import { useEffect, useRef } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger, reducedMotion } from "@/lib/gsap";

declare global {
  interface Window {
    __lenis?: Lenis;
    /** Set once the intro loader has finished, for sections that mount after its `wispa:intro` event. */
    __introDone?: boolean;
  }
}

/** Lenis smooth scrolling driven by GSAP's ticker, plus the top progress bar and in-page anchors. */
export default function SmoothScroll() {
  const barRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const bar = barRef.current;
    // A shorter glide keeps the wheel feeling direct; past ~1s the page seems to lag behind the hand.
    const lenis = reducedMotion()
      ? undefined
      : new Lenis({ duration: 0.85, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), anchors: { offset: -80 } });
    const raf = (time: number) => lenis?.raf(time * 1000);

    if (lenis) {
      window.__lenis = lenis;
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);
    }

    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (bar) bar.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    /* Fonts change line breaks: re-measure triggers once they land. */
    document.fonts?.ready.then(() => ScrollTrigger.refresh());

    return () => {
      window.removeEventListener("scroll", onScroll);
      gsap.ticker.remove(raf);
      lenis?.destroy();
      window.__lenis = undefined;
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-250 h-0.5" aria-hidden="true">
      <span ref={barRef} className="block h-full origin-left bg-linear-to-r from-accent-2 to-accent [transform:scaleX(0)]" />
    </div>
  );
}
