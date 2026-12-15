"use client";

import { useMotion } from "@/hooks/useMotion";
import { hasFinePointer, reducedMotion } from "@/lib/device";

/** Page-wide motion that isn't owned by one section:
    magnetic buttons, panels that open out to full width as they arrive, and light/dark tone switching. */
export default function MotionKit() {
  /* Mounted at the end of each page, so it sets up after that page has hydrated and cleans up when it unmounts. */
  useMotion(({ gsap, ScrollTrigger }) => {
    /* While a light band sits under the nav (or the middle of the screen, for the cursor), they switch to light tokens. */
    const nav = document.querySelector("[data-nav]");
    const tones = Array.from(document.querySelectorAll<HTMLElement>('[data-band="light"]')).flatMap((b) => [
      ScrollTrigger.create({ trigger: b, start: "top 44px", end: "bottom 44px", toggleClass: { targets: nav ? [nav] : [], className: "on-light" } }),
      ScrollTrigger.create({ trigger: b, start: "top center", end: "bottom center", toggleClass: { targets: document.documentElement, className: "on-light" } }),
    ]);
    if (reducedMotion()) return () => tones.forEach((t) => t.kill());
    const offs: Array<() => void> = [];

    /* Magnetic buttons (fine pointers only) */
    if (hasFinePointer()) {
      document.querySelectorAll<HTMLElement>("[data-magnetic]").forEach((b) => {
        const arrow = b.querySelector<HTMLElement>("[data-arrow]");
        const bx = gsap.quickTo(b, "x", { duration: 0.9, ease: "power4" });
        const by = gsap.quickTo(b, "y", { duration: 0.9, ease: "power4" });
        const ax = arrow ? gsap.quickTo(arrow, "x", { duration: 0.9, ease: "power4" }) : null;
        const ay = arrow ? gsap.quickTo(arrow, "y", { duration: 0.9, ease: "power4" }) : null;
        const move = (e: PointerEvent) => {
          const r = b.getBoundingClientRect();
          const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
          bx(x * 0.22); by(y * 0.32); ax?.(x * 0.08); ay?.(y * 0.12);
        };
        const leave = () => { bx(0); by(0); ax?.(0); ay?.(0); };
        b.addEventListener("pointermove", move);
        b.addEventListener("pointerleave", leave);
        offs.push(() => { b.removeEventListener("pointermove", move); b.removeEventListener("pointerleave", leave); });
      });
    }

    /* Feature panels open from an inset, rounded card to full bleed */
    const mm = gsap.matchMedia();
    mm.add({ wide: "(min-width: 1001px)", narrow: "(max-width: 1000px)" }, (c) => {
      const inset = c.conditions?.wide ? "2.6%" : "3.5%";
      const round = c.conditions?.wide ? "44px" : "28px";
      /* Light bands open the same way; only their background is clipped, so pinned content inside is untouched. */
      document.querySelectorAll<HTMLElement>("main [data-feature], main :not([data-band-top]) > [data-band-bg]").forEach((el) => {
        gsap.fromTo(el, { clipPath: `inset(0% ${inset} 0% ${inset} round ${round})` }, {
          clipPath: "inset(0% 0% 0% 0% round 0px)",
          ease: "none",
          scrollTrigger: { trigger: el, start: "top bottom", end: "top 18%", scrub: 0.4 },
        });
      });
    });

    return () => { offs.forEach((f) => f()); mm.revert(); tones.forEach((t) => t.kill()); };
  });

  return null;
}
