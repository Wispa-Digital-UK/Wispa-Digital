import { chartValue } from "@/lib/chart";
import type { BarListProps } from "@/types/analytics";

/** A breakdown as labelled horizontal bars, biggest first. Every bar carries its own number, so it needs no legend. */
export function BarList({ items, unit = "count", caption, empty }: BarListProps) {
  if (items.length === 0) return <p className="py-6 text-center text-sm text-ink-500">{empty}</p>;
  const max = Math.max(...items.map((item) => item.value), 1);
  const total = items.reduce((sum, item) => sum + item.value, 0);

  return (
    <ul aria-label={caption} className="space-y-3.5">
      {items.map((item) => (
        <li key={item.label}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[13px]">
            <span className="min-w-0 truncate text-ink-700">{item.label}</span>
            <span className="shrink-0 font-semibold text-ink-950 tabular-nums">
              {chartValue(item.value, unit)}
              <span className="ml-1.5 font-normal text-ink-500">{total ? Math.round((item.value / total) * 100) : 0}%</span>
            </span>
          </div>
          <span className="block h-2 overflow-hidden rounded-full bg-ink-100" aria-hidden="true">
            <span className="block h-full rounded-full bg-chart-1" style={{ width: `${(item.value / max) * 100}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}
