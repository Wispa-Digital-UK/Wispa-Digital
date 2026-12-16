"use client";

import { X } from "lucide-react";
import { useId, useRef } from "react";
import { useDrawerFocus } from "@/hooks/useDrawerFocus";
import { cn } from "@/lib/utils";
import type { SideDrawerProps } from "@/types/admin";

/**
 * A panel that slides in from the right over a dimmed page. It stays mounted and moves on a CSS transform,
 * so opening and closing cost nothing but the slide. Focus is kept inside while it is open.
 */
export function SideDrawer({ open, onClose, title, children, width = "md" }: SideDrawerProps) {
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useDrawerFocus(panel, open, onClose);

  return (
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className={cn("fixed inset-0 z-60 bg-night/60 transition-opacity duration-200", open ? "opacity-100" : "pointer-events-none opacity-0")}
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        inert={!open}
        className={cn(
          "fixed inset-y-0 right-0 z-70 flex w-full flex-col border-l border-ink-950/10 bg-card text-ink-900 shadow-lift outline-none transition-transform duration-200 ease-out will-change-transform",
          width === "lg" ? "max-w-[520px]" : "max-w-[440px]",
          open ? "translate-x-0" : "translate-x-full",
        )}
      >
        <div className="flex items-center justify-between gap-4 border-b border-ink-950/[0.06] px-6 py-4">
          <h2 id={titleId} className="text-base font-semibold">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-2 grid size-9 place-items-center rounded-full text-ink-500 transition-colors duration-150 hover:bg-ink-950/[0.06] hover:text-ink-950"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain">{children}</div>
      </div>
    </>
  );
}
