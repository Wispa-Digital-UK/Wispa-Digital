import { cn } from "@/lib/utils";
import type { ProgressBarProps } from "@/types/admin";

/** A thin bar for a share that's done, 0–100. */
export function ProgressBar({ value, label, className }: ProgressBarProps) {
  const width = Math.min(100, Math.max(0, Math.round(value)));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={width}
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-ink-100", className)}
    >
      <div className={cn("h-full rounded-full transition-[width] duration-500", width === 100 ? "bg-success-500" : "bg-accent-500")} style={{ width: `${width}%` }} />
    </div>
  );
}
