import type { ScrollTrigger } from "@/lib/gsap";

/** Smooth-scrolls the page to `y`, through Lenis when it is running. */
export function smoothScrollTo(y: number) {
  if (window.__lenis) window.__lenis.scrollTo(y, { duration: 1.1 });
  else window.scrollTo({ top: y, behavior: "smooth" });
}

/** Scrolls to step `i` of `count` inside a pinned ScrollTrigger, so scroll position and state agree. */
export function scrollToPinStep(st: ScrollTrigger, i: number, count: number) {
  smoothScrollTo(st.start + ((st.end - st.start) * i) / (count - 1));
}
