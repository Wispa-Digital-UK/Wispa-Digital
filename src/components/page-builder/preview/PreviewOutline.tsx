"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { PreviewOutlineProps } from "@/types/editor";

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

/** The section's box on the page: its frame has no box of its own (display: contents), so union its children. */
function measure(id: string): Box | null {
  const frame = document.querySelector(`[data-section-id="${CSS.escape(id)}"]`);
  const rects = Array.from(frame?.children ?? [], (child) => child.getBoundingClientRect()).filter((r) => r.height > 0);
  if (!rects.length) return null;
  const top = Math.min(...rects.map((r) => r.top));
  const bottom = Math.max(...rects.map((r) => r.bottom));
  return { top: top + window.scrollY, left: 0, width: document.documentElement.clientWidth, height: bottom - top };
}

/** A ring and name tag over a section in the preview, drawn on top so the page itself is untouched. */
export function PreviewOutline({ id, label, variant, version }: PreviewOutlineProps) {
  const [measured, setMeasured] = useState<{ id: string; box: Box | null } | null>(null);
  const frame = useRef(0);

  useLayoutEffect(() => {
    if (!id) return;
    const update = () => {
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => setMeasured({ id, box: measure(id) }));
    };
    // The observer reports once straight away, then whenever images, fonts or accordions change heights.
    const ro = new ResizeObserver(update);
    ro.observe(document.body);
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame.current);
      ro.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [id, version]);

  const box = id && measured?.id === id ? measured.box : null;
  if (!box) return null;
  return (
    <div
      className={cn(
        "pointer-events-none absolute z-400 ring-2 ring-inset",
        variant === "selected" ? "ring-[#5b8cff]" : "ring-[#5b8cff]/50",
      )}
      style={box}
      aria-hidden="true"
    >
      <span
        className={cn(
          "sticky top-2 ml-2 inline-block translate-y-2 rounded-md px-2 py-1 font-sans text-[11px] leading-none font-semibold tracking-normal text-white shadow-lg",
          variant === "selected" ? "bg-[#5b8cff]" : "bg-[#5b8cff]/70",
        )}
      >
        {label}
      </span>
    </div>
  );
}
