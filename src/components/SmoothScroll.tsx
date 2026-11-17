'use client';

import { useEffect } from 'react';
import Lenis from 'lenis';
import { gsap, ScrollTrigger, reducedMotion } from '@/lib/gsap';

declare global {
  interface Window { __lenis?: Lenis }
}

/** Lenis smooth scrolling driven by GSAP's ticker, plus the top progress bar and in-page anchors. */
export default function SmoothScroll() {
  useEffect(() => {
    const bar = document.querySelector<HTMLElement>('.progress span');
    let lenis: Lenis | null = null;

    if (!reducedMotion()) {
      lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), anchors: { offset: -80 } });
      window.__lenis = lenis;
      lenis.on('scroll', ScrollTrigger.update);
      const raf = (time: number) => lenis!.raf(time * 1000);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);
      const cleanup = () => gsap.ticker.remove(raf);
      (lenis as unknown as { __cleanup: () => void }).__cleanup = cleanup;
    }

    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (bar) bar.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* Fonts change line breaks: re-measure triggers once they land. */
    document.fonts?.ready.then(() => ScrollTrigger.refresh());

    return () => {
      window.removeEventListener('scroll', onScroll);
      (lenis as unknown as { __cleanup?: () => void } | null)?.__cleanup?.();
      lenis?.destroy();
      window.__lenis = undefined;
    };
  }, []);

  return (
    <div className="progress" aria-hidden="true">
      <span />
    </div>
  );
}
