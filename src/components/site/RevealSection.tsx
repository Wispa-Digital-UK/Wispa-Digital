"use client";

import { useSectionReveal } from "@/hooks/useSectionReveal";
import type { RevealSectionProps } from "@/types/site";

/** A <section> that reveals its heading and [data-reveal] children as it scrolls in. Its content can be server-rendered. */
export function RevealSection({ children, split = true, ...props }: RevealSectionProps) {
  const root = useSectionReveal(split);
  return (
    <section ref={root} {...props}>
      {children}
    </section>
  );
}
