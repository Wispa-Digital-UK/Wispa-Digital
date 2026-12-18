import type { KpiTileProps } from "@/types/analytics";

/** One headline number for the range. */
export function KpiTile({ label, value, note }: KpiTileProps) {
  return (
    <div className="h-full rounded-card bg-card p-5 shadow-soft ring-1 ring-line ring-inset print:shadow-none">
      <p className="text-[13px] font-medium text-ink-600">{label}</p>
      <p className="mt-3 font-display text-[28px] leading-none font-semibold tracking-tight text-ink-950 tabular-nums">{value}</p>
      {note ? <p className="mt-2 text-xs text-ink-500">{note}</p> : null}
    </div>
  );
}
