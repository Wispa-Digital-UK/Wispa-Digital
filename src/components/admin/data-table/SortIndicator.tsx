import { cn } from "@/lib/utils";
import type { SortIndicatorProps } from "@/types/admin";

/** Stacked up/down carets beside a sortable header; the active direction is drawn in the accent. */
export function SortIndicator({ direction }: SortIndicatorProps) {
  return (
    <svg viewBox="0 0 8 14" aria-hidden="true" className="h-3.5 w-2 shrink-0">
      <path d="M4 0.5 7.5 5h-7z" className={cn("transition-colors", direction === "ascending" ? "fill-accent-600" : "fill-ink-300")} />
      <path d="M4 13.5 0.5 9h7z" className={cn("transition-colors", direction === "descending" ? "fill-accent-600" : "fill-ink-300")} />
    </svg>
  );
}
