import { formatMoney } from "@/lib/utils";
import type { LeadStatsStripProps } from "@/types/admin";

/** The pipeline in four numbers, above the board. */
export function LeadStatsStrip({ stats }: LeadStatsStripProps) {
  const items = [
    { label: "Open leads", value: stats.open.toLocaleString("en-GB"), note: `${stats.fresh} not contacted yet` },
    { label: "Pipeline value", value: formatMoney(stats.pipelineValue), note: "Open leads with a budget" },
    { label: "Won this month", value: stats.wonThisMonth.toLocaleString("en-GB"), note: formatMoney(stats.wonValue) },
    { label: "Follow-ups due", value: stats.followUpsDue.toLocaleString("en-GB"), note: `${stats.mine} open leads are yours`, alert: stats.followUpsDue > 0 },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="relative overflow-hidden rounded-2xl bg-card px-4 py-3.5 shadow-soft ring-1 ring-line">
          <dt className="flex items-center gap-2 text-xs font-medium text-ink-500">
            {item.alert ? <span className="size-1.5 animate-pulse rounded-full bg-sun-500" aria-hidden="true" /> : null}
            {item.label}
          </dt>
          <dd className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-ink-950 tabular-nums">{item.value}</dd>
          <dd className="mt-0.5 truncate text-[11px] text-ink-500">{item.note}</dd>
        </div>
      ))}
    </dl>
  );
}
