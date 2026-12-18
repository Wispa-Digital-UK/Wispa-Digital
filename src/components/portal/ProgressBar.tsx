import type { ProgressBarProps } from "@/types/portal";

/** A thin teal bar for a percentage, read out as a progressbar. */
export function ProgressBar({ value, label }: ProgressBarProps) {
  const percent = Math.min(Math.max(Math.round(value), 0), 100);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-1.5 overflow-hidden rounded-full bg-ink-100"
    >
      <div className="h-full rounded-full bg-linear-to-r from-teal-400 to-cyan-400" style={{ width: `${percent}%` }} />
    </div>
  );
}
