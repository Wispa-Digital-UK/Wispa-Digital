import type { ReportCell } from "@/types/reports";

/** Order for one column; empty cells go last either way. */
export function compareCells(a: ReportCell, b: ReportCell, down: boolean): number {
  const none = (value: ReportCell) => value === null || value === "";
  if (none(a) || none(b)) return Number(none(a)) - Number(none(b));
  const order = typeof a === "string" || typeof b === "string" ? String(a).localeCompare(String(b), "en", { numeric: true }) : Number(a) - Number(b);
  return down ? -order : order;
}
