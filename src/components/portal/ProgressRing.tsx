import { clampPercent } from "@/lib/portal-story";
import type { ProgressRingProps } from "@/types/portal";

const RADIUS = 26;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** A project's progress as a ring with the percentage inside, read out as a progressbar. */
export function ProgressRing({ value, label }: ProgressRingProps) {
  const percent = clampPercent(value);
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="relative grid size-24 shrink-0 place-items-center">
      <svg viewBox="0 0 64 64" className="absolute inset-0 size-full -rotate-90" aria-hidden="true">
        <circle cx="32" cy="32" r={RADIUS} fill="none" strokeWidth="6" className="stroke-ink-100" />
        <circle
          cx="32"
          cy="32"
          r={RADIUS}
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - percent / 100)}
          className="stroke-accent-400 drop-shadow-[0_0_6px_rgb(45_212_191/0.45)] transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <span className="font-display text-xl font-semibold text-ink-950 tabular-nums">{percent}%</span>
    </div>
  );
}
