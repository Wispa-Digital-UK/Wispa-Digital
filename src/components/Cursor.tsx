"use client";

import { useEffect, useRef } from "react";
import { hasFinePointer, isPreview } from "@/lib/device";
import { loadMotion } from "@/lib/motion";

/** Dot + trailing ring. Grows over links and buttons; shows a label over [data-cursor]. */
export default function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);
  const labelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    const dot = dotRef.current;
    const ring = ringRef.current;
    const label = labelRef.current;
    if (!el || !dot || !ring || !label || !hasFinePointer() || isPreview()) return;
    let follow: ((x: number, y: number) => void) | undefined;
    let waking = false;
    let live = true;
    // GSAP is fetched on the first movement; the cursor shows once it can follow.
    const wake = (x: number, y: number) => {
      waking = true;
      loadMotion().then(({ gsap }) => {
        if (!live) return;
        gsap.set([dot, ring], { x, y });
        const dx = gsap.quickTo(dot, "x", { duration: 0.12, ease: "power3" });
        const dy = gsap.quickTo(dot, "y", { duration: 0.12, ease: "power3" });
        const rx = gsap.quickTo(ring, "x", { duration: 0.55, ease: "power3" });
        const ry = gsap.quickTo(ring, "y", { duration: 0.55, ease: "power3" });
        follow = (px, py) => { dx(px); dy(py); rx(px); ry(py); };
      });
    };

    const move = (e: PointerEvent) => {
      if (!follow) {
        if (!waking) wake(e.clientX, e.clientY);
        return;
      }
      follow(e.clientX, e.clientY);
      el.removeAttribute("data-hidden");
      const t = e.target as Element | null;
      const drag = t?.closest("[data-cursor]");
      const link = t?.closest('a, button, summary, [role="tab"]');
      el.toggleAttribute("data-drag", !!drag);
      el.toggleAttribute("data-link", !drag && !!link);
      label.textContent = drag ? drag.getAttribute("data-cursor") || "" : "";
    };
    const leave = () => el.setAttribute("data-hidden", "");
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      live = false;
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div
      ref={ref}
      data-cursor-root
      data-hidden
      aria-hidden="true"
      className="group/cursor pointer-events-none fixed top-0 left-0 z-400 hidden data-hidden:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:block"
    >
      <span ref={dotRef} className="fixed -mt-0.75 -ml-0.75 size-1.5 rounded-full bg-accent" />
      <span
        ref={ringRef}
        className="fixed -mt-4.75 -ml-4.75 grid size-9.5 place-items-center rounded-full border border-line-2 type-label tracking-[0.1em] text-accent-ink [transition:width_0.4s_var(--ease-out-expo),height_0.4s_var(--ease-out-expo),margin_0.4s_var(--ease-out-expo),background_0.4s,border-color_0.4s] group-data-link/cursor:-mt-8 group-data-link/cursor:-ml-8 group-data-link/cursor:size-16 group-data-link/cursor:border-accent group-data-link/cursor:bg-glow group-data-drag/cursor:-mt-10.5 group-data-drag/cursor:-ml-10.5 group-data-drag/cursor:size-21 group-data-drag/cursor:border-accent group-data-drag/cursor:bg-accent"
      >
        <b ref={labelRef} />
      </span>
    </div>
  );
}
