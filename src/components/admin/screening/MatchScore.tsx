import { suggestions } from "@/config/scoring";
import { suggestionText } from "@/lib/cv-match";
import { cn } from "@/lib/utils";
import type { MatchScoreProps } from "@/types/screening";

const RADIUS = 20;
const ROUND = 2 * Math.PI * RADIUS;

/** A score out of 100 as a ring in the suggestion's colour, with the suggestion said aloud to screen readers. */
export function MatchScore({ score, suggestion = null, old = false, size = "sm" }: MatchScoreProps) {
  return (
    <span className={cn("relative grid shrink-0 place-items-center", size === "lg" ? "size-20" : "size-14", suggestion ? suggestions[suggestion].ring : "text-ink-500")}>
      <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="24" cy="24" r={RADIUS} fill="none" strokeWidth="4" className="stroke-ink-950/[0.08]" />
        {score ? (
          <circle cx="24" cy="24" r={RADIUS} fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${(score / 100) * ROUND} ${ROUND}`} />
        ) : null}
      </svg>
      <span className={cn("relative font-display font-semibold tabular-nums", size === "lg" ? "text-xl" : "text-sm")}>
        {score === null ? "–" : `${score}${old ? "%" : ""}`}
        <span className="sr-only">
          {score === null ? " no score" : old ? " old scoring" : " of 100"}
          {suggestion ? `, ${suggestionText(suggestion)}` : ""}
        </span>
      </span>
    </span>
  );
}
