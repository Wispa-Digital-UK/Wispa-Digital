"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { axisValue, chartValue, longDay, niceScale, shortDay, smoothPath, sum } from "@/lib/chart";
import type { TrendChartProps } from "@/types/admin";

const H = 232;
const PAD = { top: 14, right: 14, bottom: 30, left: 30 };
/* "£12.5K" needs a wider axis than a count. */
const POUNDS_LEFT = 50;
/* Chart chrome in the admin's theme variables, so it follows dark mode: hairline grid, ink-500 axis text (AA on
   the card in both themes), a teal "today" band. Set through style, which takes var() where SVG attributes don't. */
const GRID = "var(--line)";
const AXIS_TEXT = "var(--ink-500)";
const TODAY_AXIS_TEXT = "var(--ink-800)";
const TODAY_BAND = "var(--accent-50)";
const CROSSHAIR = "var(--ink-300)";

/**
 * Daily counts over two weeks as smooth lines on one axis, with today's column picked out.
 * Hover (or focus and use the arrow keys) for a day's numbers; a table carries the same data for screen readers.
 */
export function TrendChart({ days, series, unit = "count", endsToday = true }: TrendChartProps) {
  const box = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState<number | null>(null);

  useEffect(() => {
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, []);

  const last = days.length - 1;
  const left = unit === "pounds" ? POUNDS_LEFT : PAD.left;
  const plotW = Math.max(0, width - left - PAD.right);
  const plotH = H - PAD.top - PAD.bottom;
  const step = plotW / Math.max(1, last);
  /* A date label needs about 48px: on narrow cards label every 2nd, 3rd… day, always ending on today. */
  const labelEvery = Math.max(1, Math.ceil(48 / Math.max(step, 1)));
  const { top: max, ticks } = niceScale(Math.max(0, ...series.flatMap((s) => s.values)));
  const x = (i: number) => left + i * step;
  const y = (value: number) => PAD.top + plotH - (value / max) * plotH;

  const pick = (clientX: number) => {
    const edge = box.current!.getBoundingClientRect().left;
    setIndex(Math.min(last, Math.max(0, Math.round((clientX - edge - left) / step))));
  };

  const onKey = (event: KeyboardEvent<SVGSVGElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const move = event.key === "ArrowRight" ? 1 : -1;
    setIndex((i) => Math.min(last, Math.max(0, (i ?? last) + move)));
  };

  const tipLeft = index !== null && x(index) > width / 2;

  return (
    <div className="flex h-full flex-col">
      <ul className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Legend">
        {series.map((s) => (
          <li key={s.label} className="flex items-center gap-2 text-[13px] text-ink-600">
            <span className="h-[3px] w-4 rounded-full" style={{ backgroundColor: s.color }} aria-hidden="true" />
            {s.label}
            <span className="font-semibold text-ink-950 tabular-nums">{chartValue(sum(s.values), unit)}</span>
          </li>
        ))}
      </ul>

      <div ref={box} className="relative mt-4 h-[232px] min-w-0 flex-1" onPointerMove={(event) => pick(event.clientX)} onPointerLeave={() => setIndex(null)}>
        {width ? (
          <svg
            width={width}
            height={H}
            role="img"
            aria-labelledby={titleId}
            tabIndex={0}
            onKeyDown={onKey}
            onFocus={() => setIndex(last)}
            onBlur={() => setIndex(null)}
            className="block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-500"
          >
            <title id={titleId}>
              {`${series.map((s) => `${s.label}: ${chartValue(sum(s.values), unit)}`).join(", ")} over ${days.length} days. Use the arrow keys to read each day.`}
            </title>
            {endsToday ? (
              <rect
                x={Math.max(left, x(last) - step / 2)}
                y={PAD.top - 6}
                width={Math.min(step, PAD.right + step / 2)}
                height={plotH + 6}
                rx={10}
                style={{ fill: TODAY_BAND }}
              />
            ) : null}
            {ticks.map((tick) => (
              <g key={tick}>
                <line x1={left} x2={width - PAD.right} y1={y(tick)} y2={y(tick)} style={{ stroke: GRID }} strokeWidth={1} />
                <text x={left - 10} y={y(tick)} dy="0.32em" textAnchor="end" fontSize={11} style={{ fill: AXIS_TEXT }} className="tabular-nums">
                  {axisValue(tick, unit)}
                </text>
              </g>
            ))}
            {days.map((day, i) =>
              (last - i) % labelEvery === 0 ? (
                <text
                  key={day}
                  x={x(i)}
                  y={H - 8}
                  textAnchor={i === last ? "end" : "middle"}
                  fontSize={11}
                  fontWeight={i === last && endsToday ? 600 : 400}
                  style={{ fill: i === last && endsToday ? TODAY_AXIS_TEXT : AXIS_TEXT }}
                >
                  {i === last && endsToday ? "Today" : shortDay(day)}
                </text>
              ) : null,
            )}
            {series.map((s) => {
              const line = smoothPath(s.values.map((value, i) => [x(i), y(value)] as const));
              return (
                <g key={s.label}>
                  <path d={`${line}L${x(last)},${y(0)}L${x(0)},${y(0)}Z`} fillOpacity={0.1} style={{ fill: s.color }} />
                  <path d={line} fill="none" style={{ stroke: s.color }} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                </g>
              );
            })}
            {index !== null ? <line x1={x(index)} x2={x(index)} y1={PAD.top - 6} y2={PAD.top + plotH} style={{ stroke: CROSSHAIR }} strokeWidth={1} /> : null}
            {series.map((s) => {
              const at = index ?? last;
              return <circle key={s.label} cx={x(at)} cy={y(s.values[at])} r={4.5} style={{ fill: s.color, stroke: "var(--card)" }} strokeWidth={2} />;
            })}
          </svg>
        ) : null}

        {index !== null && width ? (
          <div
            className="pointer-events-none absolute top-0 z-10 w-44 rounded-xl bg-ink-950 px-3.5 py-3 text-card shadow-lift dark:bg-ink-50 dark:text-ink-950 dark:ring-1 dark:ring-ink-200 dark:ring-inset"
            style={{ left: tipLeft ? x(index) - 12 : x(index) + 12, transform: tipLeft ? "translateX(-100%)" : undefined }}
          >
            <p className="text-xs font-medium opacity-70">{index === last && endsToday ? "Today" : longDay(days[index])}</p>
            <ul className="mt-2 space-y-1.5">
              {series.map((s) => (
                <li key={s.label} className="flex items-center gap-2 text-[13px]">
                  <span className="size-2 rounded-full ring-2 ring-card/20 dark:ring-ink-950/20" style={{ backgroundColor: s.color }} aria-hidden="true" />
                  <span className="flex-1 opacity-85">{s.label}</span>
                  <span className="font-semibold tabular-nums">{chartValue(s.values[index], unit)}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>

      {/* Wrapped: browsers don't clip a table's caption along with the table, so sr-only on the table leaks it. */}
      <div className="sr-only">
        <table>
          <caption>
            {unit === "pounds" ? "Daily totals" : "Daily counts"}, {days.length} days
          </caption>
          <thead>
            <tr>
              <th scope="col">Day</th>
              {series.map((s) => (
                <th key={s.label} scope="col">
                  {s.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {days.map((day, i) => (
              <tr key={day}>
                <th scope="row">{longDay(day)}</th>
                {series.map((s) => (
                  <td key={s.label}>{chartValue(s.values[i], unit)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
