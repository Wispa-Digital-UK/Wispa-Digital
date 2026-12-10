"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { loadedMotion } from "@/lib/motion";

/** On client-side navigation: start the new page at the top (unless a #hash asks otherwise), clear the
    light/dark tone state the last page left behind, and re-measure every scroll animation once it has laid out. */
export default function RouteSync() {
  const pathname = usePathname();
  useEffect(() => {
    document.documentElement.classList.remove("on-light");
    const nav = document.querySelector("[data-nav]");
    nav?.classList.remove("on-light");
    nav?.removeAttribute("data-hidden");
    const hash = window.location.hash;
    const lenis = window.__lenis;
    if (!hash) {
      if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
      else window.scrollTo(0, 0);
    }
    // pages create their triggers after the layout's (footer): sort so pins are measured first.
    // Before GSAP has loaded there are no triggers to measure.
    const remeasure = () => {
      const st = loadedMotion()?.ScrollTrigger;
      st?.sort();
      st?.refresh();
    };
    const t1 = requestAnimationFrame(remeasure);
    const t2 = window.setTimeout(() => {
      remeasure();
      const el = hash ? document.querySelector<HTMLElement>(hash) : null;
      if (el && lenis) lenis.scrollTo(el, { offset: -80, immediate: true, force: true });
      else if (el) el.scrollIntoView();
    }, 350);
    return () => { cancelAnimationFrame(t1); clearTimeout(t2); };
  }, [pathname]);
  return null;
}
