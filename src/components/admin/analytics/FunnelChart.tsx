import type { FunnelChartProps } from "@/types/analytics";

/** Each step's bar is sized against the first, with the share that made it from the step before. */
export function FunnelChart({ steps }: FunnelChartProps) {
  const first = steps[0]?.count ?? 0;
  if (first === 0) return <p className="py-6 text-center text-sm text-ink-500">No leads were added in this range.</p>;

  return (
    <ol aria-label="Leads at each step of the funnel" className="space-y-3">
      {steps.map((step, i) => {
        const before = i > 0 ? steps[i - 1].count : null;
        return (
          <li key={step.label} className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-3 text-[13px] sm:grid-cols-[9rem_minmax(0,1fr)]">
            <span className="text-ink-700">{step.label}</span>
            <div className="flex items-center gap-3">
              <span className="block h-7 min-w-1 rounded-md bg-chart-1" style={{ width: `${(step.count / first) * 100}%` }} aria-hidden="true" />
              <span className="shrink-0 font-semibold text-ink-950 tabular-nums">
                {step.count}
                {before !== null ? (
                  <span className="ml-1.5 font-normal text-ink-500">{before ? `${Math.round((step.count / before) * 100)}%` : "–"}</span>
                ) : null}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
