import { scoreBand } from "@/lib/cv-match";
import { cn } from "@/lib/utils";
import type { MatchScoreProps } from "@/types/screening";

const RADIUS = 20;
const ROUND = 2 * Math.PI * RADIUS;

/** A CV match out of 100 as a ring, with the band it falls in said aloud to screen readers. */
export function MatchScore({ score, size = "sm" }: MatchScoreProps) {
  const band = score === null ? null : scoreBand(score);
  return (
    <span className={cn("relative grid shrink-0 place-items-center", size === "lg" ? "size-20" : "size-14", band?.className ?? "text-ink-400")}>
      <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="24" cy="24" r={RADIUS} fill="none" strokeWidth="4" className="stroke-ink-950/[0.08]" />
        {score ? (
          <circle cx="24" cy="24" r={RADIUS} fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${(score / 100) * ROUND} ${ROUND}`} />
        ) : null}
      </svg>
      <span className={cn("relative font-display font-semibold tabular-nums", size === "lg" ? "text-xl" : "text-sm")}>
        {score === null ? "–" : `${score}%`}
        <span className="sr-only">{band ? ` CV match, ${band.label}` : " no score"}</span>
      </span>
    </span>
  );
}
