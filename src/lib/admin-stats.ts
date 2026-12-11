import { countWhere } from "@/lib/array";
import type { AdminStat, PublishableItem } from "@/types/admin";

/** "4 total · 3 published · 1 hidden" for a list page's header. */
export function visibilityStats(items: PublishableItem[], shownLabel = "published"): AdminStat[] {
  const shown = countWhere(items, (item) => item.isPublished);
  return [
    { label: "total", value: items.length, tone: "accent" },
    { label: shownLabel, value: shown, tone: "success" },
    { label: "hidden", value: items.length - shown },
  ];
}
