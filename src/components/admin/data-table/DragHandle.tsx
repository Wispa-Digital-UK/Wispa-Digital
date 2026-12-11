"use client";

import { GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DragHandleProps } from "@/types/admin";

/** The grip a row is dragged by. With keyboard focus, the up and down arrow keys move the row instead. */
export function DragHandle({ label, active, locked, describedBy, onPointerDown, onMove }: DragHandleProps) {
  return (
    <button
      type="button"
      data-drag-handle=""
      aria-label={`Reorder ${label}`}
      aria-describedby={describedBy}
      disabled={locked}
      onPointerDown={onPointerDown}
      onKeyDown={(event) => {
        const delta = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
        if (delta === 0) return;
        // The arrows move the row, not the page.
        event.preventDefault();
        onMove(delta);
      }}
      className={cn(
        "inline-grid size-8 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-ink-300 transition-colors duration-150 select-none group-hover/row:text-ink-500",
        "hover:bg-accent-50 hover:text-accent-700 active:cursor-grabbing",
        "disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-ink-300",
        active && "bg-accent-500 text-on-accent shadow-glow hover:bg-accent-500 hover:text-on-accent",
      )}
    >
      <GripVertical className="size-4" aria-hidden="true" />
    </button>
  );
}
