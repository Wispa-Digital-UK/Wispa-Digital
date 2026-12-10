import { lengthStatus } from "@/lib/seo-score";
import { cn } from "@/lib/utils";
import type { SeoLengthMeterProps } from "@/types/admin";

const TONES = {
  missing: { bar: "bg-danger-500", text: "text-danger-600", label: "Missing" },
  short: { bar: "bg-sun-400", text: "text-sun-700", label: "Too short" },
  long: { bar: "bg-sun-400", text: "text-sun-700", label: "Too long" },
  good: { bar: "bg-success-600", text: "text-success-700", label: "Good length" },
} as const;

/** Red, amber or green against Google's limits, with the count. */
export function SeoLengthMeter({ length, range }: SeoLengthMeterProps) {
  const tone = TONES[lengthStatus(length, range)];
  const [, max] = range;
  return (
    <span className="flex items-center gap-2 text-[11px] tabular-nums">
      <span className="h-1 w-14 overflow-hidden rounded-full bg-ink-100" aria-hidden="true">
        <span className={cn("block h-full rounded-full", tone.bar)} style={{ width: `${Math.min(100, (length / max) * 100)}%` }} />
      </span>
      <span className={tone.text}>
        {length}/{max} · {tone.label}
      </span>
    </span>
  );
}
