import Link from "next/link";
import { suggestions } from "@/config/scoring";
import { filteredHref } from "@/lib/hiring-links";
import { cn } from "@/lib/utils";
import type { SuggestionBarProps } from "@/types/hiring";

/** The bar's colours, checked for colour blindness and dark mode. The names and numbers below say the same in words. */
const PARTS = [
  { key: "accept", color: "bg-emerald-600 dark:bg-emerald-500" },
  { key: "waitlist", color: "bg-amber-600" },
  { key: "over_experienced", color: "bg-cyan-600" },
  { key: "reject", color: "bg-rose-600 dark:bg-rose-500" },
] as const;

/** What the scores suggest, as one bar. Each name opens its people. */
export function SuggestionBar({ jobId, counts }: SuggestionBarProps) {
  const total = PARTS.reduce((sum, part) => sum + counts[part.key], 0);
  const share = (count: number) => (total ? Math.round((count / total) * 100) : 0);
  return (
    <div>
      <h3 className="text-[13px] font-medium text-ink-800">Suggested</h3>
      <div className="mt-2.5 flex h-3 gap-0.5" aria-hidden="true">
        {total ? (
          PARTS.filter((part) => counts[part.key] > 0).map((part) => (
            <span
              key={part.key}
              title={`${suggestions[part.key].label}: ${counts[part.key]} (${share(counts[part.key])}%)`}
              className={cn("h-full min-w-1.5 rounded-[3px] transition-opacity hover:opacity-80", part.color)}
              style={{ flexGrow: counts[part.key] }}
            />
          ))
        ) : (
          <span className="h-full flex-1 rounded-[3px] bg-ink-950/[0.06]" />
        )}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
        {PARTS.map((part) => (
          <li key={part.key}>
            <Link href={filteredHref({ job: jobId, view: part.key })} className="flex items-center gap-2 text-[13px] text-ink-700 hover:text-ink-950">
              <span className={cn("size-2.5 shrink-0 rounded-[3px]", part.color)} aria-hidden="true" />
              {suggestions[part.key].label}
              <span className="font-semibold text-ink-950 tabular-nums">{counts[part.key]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
