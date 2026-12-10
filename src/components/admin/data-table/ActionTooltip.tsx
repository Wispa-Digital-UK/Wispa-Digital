import { cn } from "@/lib/utils";
import type { ActionTooltipProps } from "@/types/admin";

/**
 * The small label over a row action, shown on hover or keyboard focus of its `group/action` parent.
 * Purely visual: the button carries its own accessible name, so this is hidden from screen readers.
 */
export function ActionTooltip({ label, alert = false }: ActionTooltipProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 -translate-x-1/2 rounded-md px-2 py-1 text-[11px] leading-4 font-medium whitespace-nowrap shadow-raised",
        "transition-[opacity,translate] duration-150",
        alert
          ? "translate-y-0 bg-danger-600 text-white opacity-100 dark:text-night"
          : "translate-y-0.5 bg-ink-950 text-card opacity-0 group-hover/action:translate-y-0 group-hover/action:opacity-100 group-hover/action:delay-150 group-focus-visible/action:translate-y-0 group-focus-visible/action:opacity-100",
      )}
    >
      {label}
    </span>
  );
}
