import { MAX_RANGE_DAYS, rangeDays } from "@/config/analytics";
import { formatDate } from "@/lib/dates";
import type { AnalyticsRange, AnalyticsRangeKey, BreakdownItem } from "@/types/analytics";

const DAY = 86_400_000;

const toIso = (time: number) => new Date(time).toISOString().slice(0, 10);
const toTime = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

/**
 * The days a report covers. A preset ends today; a custom range is put in order, kept out of the future
 * and capped at a year. A custom range missing either end falls back to the last 30 days.
 */
export function resolveRange(key: AnalyticsRangeKey, from: string | undefined, to: string | undefined, today: string): AnalyticsRange {
  const end = toTime(today);
  if (key !== "custom" || !from || !to) {
    const preset = key === "custom" ? "30d" : key;
    const days = rangeDays[preset];
    return { key: preset, from: toIso(end - (days - 1) * DAY), to: today, days, label: `Last ${days} days`, endsToday: true };
  }
  let start = Math.min(toTime(from), toTime(to), end);
  const stop = Math.min(Math.max(toTime(from), toTime(to)), end);
  start = Math.max(start, stop - (MAX_RANGE_DAYS - 1) * DAY);
  const days = Math.round((stop - start) / DAY) + 1;
  const range = { from: toIso(start), to: toIso(stop) };
  return { key, ...range, days, label: `${formatDate(range.from)} – ${formatDate(range.to)}`, endsToday: range.to === today };
}

/** The query string for a report, keeping the range when the tab changes and the other way round. */
export function analyticsHref(tab: string, range: AnalyticsRange): string {
  const params = new URLSearchParams({ tab, range: range.key });
  if (range.key === "custom") {
    params.set("from", range.from);
    params.set("to", range.to);
  }
  return `/admin/analytics?${params}`;
}

/** "Nov" for yyyy-mm, with the year added for January so a 12-month axis reads across the turn of the year. */
export function monthLabel(month: string): string {
  const date = new Date(`${month}-01T00:00:00Z`);
  const name = date.toLocaleString("en-GB", { month: "short", timeZone: "UTC" });
  return date.getUTCMonth() === 0 ? `${name} ${date.getUTCFullYear()}` : name;
}

/** "November 2026". */
export function longMonth(month: string): string {
  return new Date(`${month}-01T00:00:00Z`).toLocaleString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
}

/** The biggest few as they are, the rest added up as "Other". */
export function foldBreakdown(items: BreakdownItem[], limit: number): BreakdownItem[] {
  if (items.length <= limit) return items;
  const rest = items.slice(limit - 1).reduce((total, item) => total + item.value, 0);
  return [...items.slice(0, limit - 1), { label: "Other", value: rest }];
}
