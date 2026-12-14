"use client";

import { useEffect, useRef, type RefObject } from "react";
import { reducedMotion } from "@/lib/device";
import { loadedMotion } from "@/lib/motion";

/**
 * For a filtered list: whenever `filter` changes, bring the newly shown [data-reveal] items in, and re-measure
 * the scroll animations further down the page, which moved as the list changed height. Skips the first render.
 */
export function useFilterReveal(list: RefObject<HTMLElement | null>, filter: string) {
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const motion = loadedMotion();
    if (!motion) return;
    const items = list.current?.querySelectorAll("[data-reveal]");
    if (items?.length) {
      if (reducedMotion()) motion.gsap.set(items, { autoAlpha: 1, y: 0 });
      else motion.gsap.fromTo(items, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, stagger: 0.06, duration: 0.9, overwrite: true });
    }
    const frame = requestAnimationFrame(() => motion.ScrollTrigger.refresh());
    return () => cancelAnimationFrame(frame);
  }, [list, filter]);
}
