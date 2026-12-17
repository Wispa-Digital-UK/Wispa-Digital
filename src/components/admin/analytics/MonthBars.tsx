import { chartValue } from "@/lib/chart";
import { longMonth, monthLabel } from "@/lib/analytics";
import type { MonthBarsProps } from "@/types/analytics";

/** Twelve months as columns. Hover a column for its number; a table carries the same data for screen readers. */
export function MonthBars({ months, unit = "count", caption, color }: MonthBarsProps) {
  const max = Math.max(...months.map((month) => month.value), 1);
  const total = months.reduce((sum, month) => sum + month.value, 0);

  return (
    <div>
      <p className="mb-4 text-[13px] text-ink-600">
        12 months <span className="ml-1 font-semibold text-ink-950 tabular-nums">{chartValue(total, unit)}</span>
      </p>
      <div className="flex h-44 items-end gap-1.5 border-b border-line sm:gap-2" aria-hidden="true">
        {months.map((month) => (
          <div key={month.month} className="group relative flex h-full flex-1 items-end">
            <span
              className="block w-full rounded-t-[4px] transition-opacity duration-150 group-hover:opacity-80"
              style={{ height: `${(month.value / max) * 100}%`, backgroundColor: color }}
            />
            <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 -translate-x-1/2 rounded-lg bg-ink-950 px-2.5 py-1.5 text-xs whitespace-nowrap text-card opacity-0 shadow-lift transition-opacity duration-150 group-hover:opacity-100 dark:bg-ink-50 dark:text-ink-950">
              {longMonth(month.month)} · <span className="font-semibold tabular-nums">{chartValue(month.value, unit)}</span>
            </span>
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-1.5 sm:gap-2" aria-hidden="true">
        {months.map((month, i) => (
          <span key={month.month} className="flex-1 text-center text-[11px] text-ink-500">
            {/* Every other month, ending on the latest, so the labels never crowd. */}
            {(months.length - 1 - i) % 2 === 0 ? monthLabel(month.month) : ""}
          </span>
        ))}
      </div>

      {/* Wrapped: browsers don't clip a table's caption along with the table, so sr-only on the table leaks it. */}
      <div className="sr-only">
        <table>
          <caption>{caption}</caption>
          <thead>
            <tr>
              <th scope="col">Month</th>
              <th scope="col">{unit === "pounds" ? "Amount" : "Count"}</th>
            </tr>
          </thead>
          <tbody>
            {months.map((month) => (
              <tr key={month.month}>
                <th scope="row">{longMonth(month.month)}</th>
                <td>{chartValue(month.value, unit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
