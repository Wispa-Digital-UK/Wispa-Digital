import { LocalTime } from "@/components/ui/LocalTime";
import { checkedHow, scoreText } from "@/lib/cv-match";
import type { MatchHistoryProps } from "@/types/screening";

/** Every check of this CV, newest first, and who or what asked for it. */
export function MatchHistory({ screenings }: MatchHistoryProps) {
  return (
    <details className="text-[13px]">
      <summary className="w-fit cursor-pointer font-medium text-ink-600 hover:text-ink-900">Screening history ({screenings.length})</summary>
      <ul className="mt-2.5 grid gap-2 text-ink-600">
        {screenings.map((item, index) => (
          <li key={item.id} className="flex flex-wrap justify-between gap-x-4">
            <span>
              <LocalTime value={item.createdAt} /> · {checkedHow(item, screenings[index + 1])}
            </span>
            <span className="tabular-nums">
              {item.scored ? scoreText(item.scored.total, item.scored.high) : item.score === null ? "No score" : `Old scoring: ${item.score}%`}
              {index === 0 ? " (current)" : ""}
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}
