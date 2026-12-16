import { StatusBadge } from "@/components/admin/StatusBadge";
import { formatDateTime } from "@/lib/utils";
import type { ActivityTimelineProps } from "@/types/admin";

/** A record's history from the activity log, newest first, on a thin rail. */
export function ActivityTimeline({ entries, empty = "Nothing has changed yet." }: ActivityTimelineProps) {
  if (entries.length === 0) return <p className="text-sm text-ink-500">{empty}</p>;
  return (
    <ol className="relative space-y-4 before:absolute before:inset-y-1 before:left-[5px] before:w-px before:bg-ink-950/10">
      {entries.map((entry) => (
        <li key={entry.id} className="relative pl-6">
          <span className="absolute top-1.5 left-0 size-[11px] rounded-full bg-card ring-2 ring-teal-400/70" aria-hidden="true" />
          <p className="text-sm text-ink-900">{entry.summary}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-500">
            <StatusBadge status={entry.action} />
            <span>{entry.actorEmail}</span>
            <span aria-hidden="true">·</span>
            <time dateTime={new Date(entry.createdAt).toISOString()}>{formatDateTime(entry.createdAt)}</time>
          </p>
        </li>
      ))}
    </ol>
  );
}
