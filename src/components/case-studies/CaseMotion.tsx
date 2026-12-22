"use client";

import { useMotion } from "@/hooks/useMotion";
import { reducedMotion } from "@/lib/device";

/**
 * Scroll motion for a case study's chapters, on top of each band's own reveal (RevealSection splits its h2 and
 * fades up its [data-reveal] items). It reads markers the case study components set, so they stay server-rendered:
 *  - [data-case-split]  panel and point headings rise line by line, like the section titles;
 *  - [data-case-media]  frames open from an inset, rounded card as they scroll in, like the case-studies hub;
 *  - [data-case-rule]   the rules under list rows draw across from the left.
 * Only bands are touched ([data-case-band]): the hero keeps its CSS entrance. Like every setup through useMotion,
 * GSAP loads on the first interaction, the markup shows in its final state until then, and reduced motion skips it.
 */
export function CaseMotion() {
  useMotion(({ gsap, splitReveal }) => {
    if (reducedMotion()) return;
    const bands = "main [data-case-band]";

    document.querySelectorAll(`${bands} [data-case-split]`).forEach((heading) => splitReveal(heading, { start: "top 88%" }));

    document.querySelectorAll<HTMLElement>(`${bands} [data-case-media]`).forEach((frame) => {
      gsap.fromTo(
        frame,
        { clipPath: "inset(7% 7% 7% 7% round 40px)" },
        { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "none", scrollTrigger: { trigger: frame, start: "top 96%", end: "top 40%", scrub: 0.5 } },
      );
    });

    document.querySelectorAll<HTMLElement>(`${bands} [data-case-rule]`).forEach((rule) => {
      gsap.fromTo(
        rule,
        { scaleX: 0 },
        { scaleX: 1, duration: 1.2, scrollTrigger: { trigger: rule, start: "top 94%", once: true, toggleActions: "play none none none" } },
      );
    });
  });

  return null;
}
