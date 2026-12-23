import { StatusBadge } from "@/components/admin/StatusBadge";
import type { ActivityTimelineProps } from "@/types/admin";
import { LocalTime } from "@/components/ui/LocalTime";
import { ShowMoreList } from "@/components/ui/ShowMoreList";

/** A record's history from the activity log, newest first, on a thin rail; with `initial`, that many and a button for the rest. */
export function ActivityTimeline({ entries, empty = "Nothing has changed yet.", initial }: ActivityTimelineProps) {
  if (entries.length === 0) return <p className="text-sm text-ink-500">{empty}</p>;
  const rail = "relative space-y-4 before:absolute before:inset-y-1 before:left-[5px] before:w-px before:bg-ink-950/10";
  const rows = entries.map((entry) => (
    <li key={entry.id} className="relative pl-6">
      <span className="absolute top-1.5 left-0 size-[11px] rounded-full bg-card ring-2 ring-teal-400/70" aria-hidden="true" />
      <p className="text-sm text-ink-900">{entry.summary}</p>
      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-500">
        <StatusBadge status={entry.action} />
        <span>{entry.actorEmail}</span>
        <span aria-hidden="true">·</span>
        <LocalTime value={entry.createdAt} />
      </p>
    </li>
  ));
  return initial ? <ShowMoreList as="ol" items={rows} initial={initial} noun="entries" className={rail} /> : <ol className={rail}>{rows}</ol>;
}
