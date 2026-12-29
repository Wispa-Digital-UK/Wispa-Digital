import type { ReportCellViewProps } from "@/types/reports";

/** One value: ticks are said in words to screen readers, and nothing shows for what the CV doesn't say. */
export function ReportCellView({ value, kind }: ReportCellViewProps) {
  if (typeof value === "boolean") {
    return (
      <span className={value ? "text-success-700" : "text-ink-500"}>
        <span aria-hidden="true">{value ? "✓" : "✗"}</span>
        <span className="sr-only">{value ? "Found" : "Not found in CV"}</span>
      </span>
    );
  }
  if (value === null || value === "") return <span className="text-ink-400">—</span>;
  return kind === "percent" ? `${Math.round(Number(value) * 1000) / 10}%` : value;
}
