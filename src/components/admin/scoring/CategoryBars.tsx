import type { CategoryBarsProps } from "@/types/scoring";

/** Each category's points out of its most. */
export function CategoryBars({ categories }: CategoryBarsProps) {
  return (
    <ul className="grid gap-2.5">
      {categories.map(({ key, name, points, max }) => (
        <li key={key} className="grid gap-1.5">
          <span className="flex justify-between gap-3 text-[13px]">
            <span className="text-ink-700">{name}</span>
            <span className="shrink-0 text-ink-900 tabular-nums">
              {points} of {max}
            </span>
          </span>
          <span className="h-1 overflow-hidden rounded-full bg-ink-950/[0.06]" aria-hidden="true">
            <span className="block h-full rounded-full bg-cyan-400" style={{ width: `${max ? (points / max) * 100 : 0}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}
