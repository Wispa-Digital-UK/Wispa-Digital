"use client";

import { useRef } from "react";
import { gsap, useGSAP, reducedMotion } from "@/lib/gsap";
import { Signal } from "./Icons";

/** Short intro: the signal draws in, a counter runs, the curtain lifts. Fires `wispa:intro` when done. */
export default function Loader() {
  const ref = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);

  useGSAP(() => {
    const el = ref.current!;
    const count = countRef.current!;
    const done = () => {
      window.__introDone = true;
      window.dispatchEvent(new Event("wispa:intro"));
    };
    if (reducedMotion() || sessionStorage.getItem("wispa-intro")) {
      el.style.display = "none";
      done();
      return;
    }
    sessionStorage.setItem("wispa-intro", "1");
    const arcs = el.querySelectorAll("path");
    const n = { v: 0 };
    const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
    // Kept short: the hero waits for `wispa:intro`, so every tenth of a second here delays the first real content.
    tl.from(arcs, { drawSVG: 0, opacity: 0, scale: 0.6, transformOrigin: "50% 100%", stagger: { each: 0.07, from: "end" }, duration: 0.5 })
      .to(n, { v: 100, duration: 0.6, ease: "power2.inOut", onUpdate: () => { count.textContent = String(Math.round(n.v)).padStart(3, "0"); } }, 0)
      .to(barRef.current, { scaleX: 1, duration: 0.6, ease: "power2.inOut" }, 0)
      .to(innerRef.current, { yPercent: -30, autoAlpha: 0, duration: 0.4, ease: "power3.in" }, 0.6)
      .to(el, { clipPath: "inset(0 0 100% 0)", duration: 0.65, ease: "expo.inOut", onStart: done }, 0.7)
      .set(el, { display: "none" });
  });

  return (
    <div ref={ref} aria-hidden="true" className="fixed inset-0 z-500 grid place-items-center bg-[#04070c] text-[#edf4f6] [clip-path:inset(0)]">
      <div ref={innerRef} className="grid w-[min(240px,60vw)] justify-items-center gap-6.5">
        <Signal className="w-18 overflow-visible text-[#5ce3df]" />
        <div className="h-px w-full bg-[rgb(156_220_226/0.18)]">
          <i ref={barRef} className="block h-full origin-left bg-[#5ce3df] [transform:scaleX(0)]" />
        </div>
        <div className="flex w-full justify-between type-label tracking-[0.22em] text-[#7e8f9d]">
          <span>Wispa / Digital</span>
          <span ref={countRef} className="text-[#edf4f6] tabular-nums">000</span>
        </div>
      </div>
    </div>
  );
}
