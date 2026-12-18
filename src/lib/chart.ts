/* Small helpers for the admin's hand-drawn SVG charts (no chart library in the bundle). */

import type { ChartUnit } from "@/types/analytics";

export type ChartPoint = readonly [x: number, y: number];

/**
 * A smooth SVG path through the points that never overshoots them (monotone cubic,
 * Fritsch–Carlson), so a run of zeros stays flat on the baseline instead of dipping below it.
 */
export function smoothPath(points: readonly ChartPoint[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M${points[0][0]},${points[0][1]}`;
  const n = points.length;
  const dx = points.slice(1).map(([x], i) => x - points[i][0]);
  const slope = points.slice(1).map(([, y], i) => (y - points[i][1]) / dx[i]);
  const tangent = points.map((_, i) => {
    if (i === 0) return slope[0];
    if (i === n - 1) return slope[n - 2];
    return slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2;
  });
  for (let i = 0; i < n - 1; i++) {
    if (slope[i] === 0) {
      tangent[i] = 0;
      tangent[i + 1] = 0;
      continue;
    }
    const a = tangent[i] / slope[i];
    const b = tangent[i + 1] / slope[i];
    const h = a * a + b * b;
    if (h > 9) {
      const t = 3 / Math.sqrt(h);
      tangent[i] = t * a * slope[i];
      tangent[i + 1] = t * b * slope[i];
    }
  }
  let d = `M${points[0][0]},${points[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    const third = dx[i] / 3;
    d += `C${x0 + third},${y0 + tangent[i] * third} ${x1 - third},${y1 - tangent[i + 1] * third} ${x1},${y1}`;
  }
  return d;
}

/** A round top for a count axis with `steps` gridlines: 0–4 for small counts, then 1/2/5 × 10ⁿ steps. */
export function niceScale(max: number, steps = 4): { top: number; ticks: number[] } {
  const raw = Math.max(max, steps) / steps;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= raw) ?? raw;
  const top = Math.ceil(Math.max(max, 1) / step) * step;
  return { top, ticks: Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step) };
}

const dayFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const longDayFormat = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

/** "3 Dec" for an ISO date (the dates are calendar days, so read them as UTC). */
export const shortDay = (iso: string) => dayFormat.format(new Date(`${iso}T00:00:00Z`));

/** "Wednesday 3 December". */
export const longDay = (iso: string) => longDayFormat.format(new Date(`${iso}T00:00:00Z`));

export const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

const compactPounds = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", notation: "compact", maximumFractionDigits: 1 });
const pounds = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 });

/** A chart value in full: "£12,500" or "1,204". */
export const chartValue = (value: number, unit: ChartUnit = "count") => (unit === "pounds" ? pounds.format(value) : value.toLocaleString("en-GB"));

/** A short axis label: "£1.5K" or "40". */
export const axisValue = (value: number, unit: ChartUnit = "count") => (unit === "pounds" ? compactPounds.format(value) : String(value));
