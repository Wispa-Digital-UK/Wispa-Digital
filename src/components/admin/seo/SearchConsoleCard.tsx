import { ExternalLink, FlaskConical } from "lucide-react";
import { tones } from "@/components/admin/dashboard/tones";
import { TrendChart } from "@/components/admin/dashboard/TrendChart";
import { flushCardClasses } from "@/lib/ui-classes";
import type { SearchConsoleCardProps } from "@/types/admin";

const number = new Intl.NumberFormat("en-GB");

/** Clicks, impressions, CTR and position from Google Search Console. Until a property is connected it shows labelled sample data. */
export function SearchConsoleCard({ summary }: SearchConsoleCardProps) {
  const stats = [
    { label: "Clicks", value: number.format(summary.totals.clicks) },
    { label: "Impressions", value: number.format(summary.totals.impressions) },
    { label: "Average CTR", value: `${summary.totals.ctr.toFixed(1)}%` },
    { label: "Average position", value: summary.totals.position.toFixed(1) },
  ];

  return (
    <section aria-labelledby="search-console" className={flushCardClasses}>
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-4">
        <h2 id="search-console" className="flex items-center gap-2 text-sm font-semibold text-ink-950">
          <span className="grid size-5 place-items-center rounded-md bg-linear-to-br from-sky-400 to-emerald-400 text-[10px] font-bold text-white" aria-hidden="true">
            G
          </span>
          Search performance
        </h2>
        <span className="text-xs text-ink-500">Last {summary.days.length} days</span>
        {summary.demo ? (
          <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-sun-50 px-2.5 py-1 text-[11px] font-semibold text-sun-700 ring-1 ring-sun-100 ring-inset">
            <FlaskConical className="size-3.5" aria-hidden="true" /> Demo data, not connected
          </span>
        ) : null}
      </div>

      <dl className="grid grid-cols-2 divide-line border-b border-line sm:grid-cols-4 sm:divide-x">
        {stats.map((stat) => (
          <div key={stat.label} className="px-5 py-4">
            <dt className="text-xs text-ink-500">{stat.label}</dt>
            <dd className="mt-1 text-2xl font-semibold text-ink-950 tabular-nums">{stat.value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 p-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="min-h-[300px]">
          <TrendChart days={summary.days} series={[{ label: "Clicks", color: tones.teal.color, values: summary.clicks }]} />
        </div>
        <div>
          <h3 className="text-[13px] font-semibold text-ink-900">Top searches</h3>
          <table className="mt-2 w-full text-[13px]">
            <thead>
              <tr className="text-left text-xs text-ink-500">
                <th scope="col" className="py-1.5 font-medium">Query</th>
                <th scope="col" className="py-1.5 text-right font-medium">Clicks</th>
                <th scope="col" className="py-1.5 text-right font-medium">Position</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {summary.topQueries.map((row) => (
                <tr key={row.query}>
                  <td className="truncate py-2 pr-3 text-ink-800">{row.query}</td>
                  <td className="py-2 text-right text-ink-950 tabular-nums">{number.format(row.clicks)}</td>
                  <td className="py-2 text-right text-ink-600 tabular-nums">{row.position.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {summary.demo ? (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line bg-paper/60 px-5 py-3 text-xs text-ink-600">
          These figures are samples so you can see the layout. Real numbers appear once the site is verified in Search Console and its API is connected.
          <a href="https://search.google.com/search-console" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-accent-700 hover:underline">
            Open Search Console <ExternalLink className="size-3" aria-hidden="true" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </p>
      ) : null}
    </section>
  );
}
