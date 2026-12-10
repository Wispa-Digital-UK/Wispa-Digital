"use client";

import { useEffect, useRef } from "react";
import { isPreview, reducedMotion } from "@/lib/device";
import { onFirstInteraction } from "@/lib/interaction";
import { loadMotion } from "@/lib/motion";

/** Lenis smooth scrolling driven by GSAP's ticker, plus the top progress bar and in-page anchors.
    Lenis and GSAP arrive with the first scroll or touch, so neither weighs on the first load. */
export default function SmoothScroll() {
  const barRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const bar = barRef.current;
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (bar) bar.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if (isPreview()) return () => window.removeEventListener("scroll", onScroll);
    let live = true;
    let stopLenis = () => {};
    const stopWaiting = onFirstInteraction(() => {
      Promise.all([loadMotion(), reducedMotion() ? null : import("lenis")]).then(([{ gsap, ScrollTrigger }, lenisModule]) => {
        if (!live) return;
        /* Fonts change line breaks: re-measure triggers once they land. */
        document.fonts?.ready.then(() => ScrollTrigger.refresh());
        if (!lenisModule) return;
        // A shorter glide keeps the wheel feeling direct; past ~1s the page seems to lag behind the hand.
        const lenis = new lenisModule.default({ duration: 0.85, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), anchors: { offset: -80 } });
        const raf = (time: number) => lenis.raf(time * 1000);
        window.__lenis = lenis;
        lenis.on("scroll", ScrollTrigger.update);
        gsap.ticker.add(raf);
        gsap.ticker.lagSmoothing(0);
        stopLenis = () => {
          gsap.ticker.remove(raf);
          lenis.destroy();
          window.__lenis = undefined;
        };
      });
    });

    return () => {
      live = false;
      stopWaiting();
      stopLenis();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-250 h-0.5" aria-hidden="true">
      <span ref={barRef} className="block h-full origin-left bg-linear-to-r from-accent-2 to-accent [transform:scaleX(0)]" />
    </div>
  );
}
