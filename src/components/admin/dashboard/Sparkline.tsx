import { smoothPath } from "@/lib/chart";
import type { SparklineProps } from "@/types/admin";

const W = 200;
const H = 52;
const PAD = 4;

/** A tile's two-week trend: one smooth line with a soft wash under it and a dot on today. Decorative; the tile states the number. */
export function Sparkline({ values, color }: SparklineProps) {
  const max = Math.max(...values, 1);
  const points = values.map((value, i) => [(i / Math.max(1, values.length - 1)) * W, H - PAD - (value / max) * (H - PAD * 2)] as const);
  const line = smoothPath(points);
  const id = `spark-${color.replace(/\W/g, "")}`;
  const end = points.at(-1) ?? [W, H - PAD];

  return (
    <div className="relative h-13" aria-hidden="true">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="size-full overflow-visible">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopOpacity="0.18" style={{ stopColor: color }} />
            <stop offset="1" stopOpacity="0" style={{ stopColor: color }} />
          </linearGradient>
        </defs>
        <path d={`${line}L${W},${H}L0,${H}Z`} fill={`url(#${id})`} />
        <path d={line} fill="none" style={{ stroke: color }} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <span
        className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-card"
        style={{ left: "100%", top: `${(end[1] / H) * 100}%`, backgroundColor: color }}
      />
    </div>
  );
}
