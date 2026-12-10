"use client";

import { useEffect, useRef } from "react";
import { fitCanvas } from "@/lib/canvas";
import { caseArt } from "@/lib/caseArt";
import { reducedMotion } from "@/lib/device";
import { clamp } from "@/lib/math";
import { pointerOffset } from "@/lib/pointer";
import { cn } from "@/lib/utils";
import type { CanvasFonts, CaseArtDraw, CaseKind, Pointer } from "@/types/canvas";
import type { CaseArtProps } from "@/types/site";

const BACKDROP: Record<CaseKind, string> = {
  fis: "bg-[radial-gradient(110%_80%_at_85%_0%,rgb(47_201_207/0.32),transparent_60%),linear-gradient(160deg,#0b3540,#04121b_78%)]",
  sd: "bg-[radial-gradient(90%_75%_at_50%_42%,#2c3632,#111816_78%)]",
  engine:
    "bg-[#06101d] bg-[radial-gradient(70%_60%_at_50%_46%,rgb(25_195_204/0.12),transparent_70%),linear-gradient(rgb(92_227_223/0.06)_1px,transparent_1px),linear-gradient(90deg,rgb(92_227_223/0.06)_1px,transparent_1px)] [background-size:auto,40px_40px,40px_40px]",
};

export default function CaseArt({ kind, active }: CaseArtProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(active);

  useEffect(() => {
    activeRef.current = active;
    window.dispatchEvent(new Event("wispa:case"));
  }, [active]);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const reduce = reducedMotion();
    const root = getComputedStyle(document.documentElement);
    const fonts: CanvasFonts = { display: root.getPropertyValue("--font-site-display").trim() || "Manrope, sans-serif", body: root.getPropertyValue("--font-site-body").trim() || "DM Sans, sans-serif" };
    const ptr: Pointer = { x: 0, y: 0 }, target: Pointer = { x: 0, y: 0 };
    let draw: CaseArtDraw = () => {};
    let raf = 0, running = false, visible = false, t = 1.2, last = 0;
    const size = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      fitCanvas(canvas, ctx, w, h);
      draw = caseArt[kind](w, h, fonts);
      draw(ctx, reduce ? 6 : t, ptr);
    };
    const loop = (now: number) => {
      t += clamp((now - last) / 1000, 0, 0.05); last = now;
      ptr.x += (target.x - ptr.x) * 0.05; ptr.y += (target.y - ptr.y) * 0.05;
      draw(ctx, t, ptr);
      if (running) raf = requestAnimationFrame(loop);
    };
    const sync = () => {
      const on = visible && activeRef.current && !reduce && !document.hidden;
      if (on === running) return;
      running = on;
      if (on) { last = performance.now(); raf = requestAnimationFrame(loop); } else cancelAnimationFrame(raf);
    };
    const host = canvas.parentElement ?? canvas;
    const move = (e: PointerEvent) => { [target.x, target.y] = pointerOffset(e, host); };
    const leave = () => { target.x = 0; target.y = 0; };
    host.addEventListener("pointermove", move); host.addEventListener("pointerleave", leave);
    size();
    document.fonts?.ready.then(size);
    const ro = new ResizeObserver(size); ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); });
    io.observe(canvas);
    window.addEventListener("wispa:case", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      running = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      host.removeEventListener("pointermove", move); host.removeEventListener("pointerleave", leave);
      window.removeEventListener("wispa:case", sync); document.removeEventListener("visibilitychange", sync);
    };
  }, [kind]);

  return (
    <div data-art className={cn("absolute inset-0 overflow-hidden", BACKDROP[kind])}>
      <canvas ref={ref} className="absolute inset-0 size-full" aria-hidden="true" />
    </div>
  );
}
