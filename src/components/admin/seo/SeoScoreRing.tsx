import { seoBand } from "@/lib/seo-score";
import { cn } from "@/lib/utils";
import type { SeoScoreRingProps } from "@/types/admin";

const R = 42;
const C = 2 * Math.PI * R;

/** The SEO score as a ring with the number in the middle; the band's word sits beside it, so colour isn't the only cue. */
export function SeoScoreRing({ score, size = 112, className }: SeoScoreRingProps) {
  const band = seoBand(score);
  return (
    <div className={cn("relative shrink-0", className)} style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={R} fill="none" strokeWidth="9" className="stroke-ink-100" />
        <circle
          cx="50"
          cy="50"
          r={R}
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={C}
          strokeDashoffset={C * (1 - score / 100)}
          className={cn("transition-[stroke-dashoffset] duration-700", band.stroke)}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center">
        <span className="text-center leading-none">
          <span className="block font-display text-[28px] font-semibold text-ink-950 tabular-nums" style={{ fontSize: size * 0.26 }}>
            {score}
          </span>
          <span className="mt-1 block text-[10px] font-medium tracking-[0.08em] text-ink-500 uppercase">of 100</span>
        </span>
      </span>
    </div>
  );
}
