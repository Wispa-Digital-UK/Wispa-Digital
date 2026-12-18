import { EmptyState } from "@/components/ui/EmptyState";
import { portalEventLabels } from "@/config/portal";
import { formatPounds } from "@/lib/billing";
import { formatDate } from "@/lib/utils";
import type { PortalActivityListProps } from "@/types/portal";

/** What happened lately on the client's account, newest first, in their terms. */
export function PortalActivityList({ events }: PortalActivityListProps) {
  if (events.length === 0) {
    return <EmptyState title="Nothing yet" description="Invoices, payments, proposals and work ready for review will show here." />;
  }
  return (
    <ol className="space-y-4 px-5 py-4">
      {events.map((event, index) => (
        <li key={`${event.kind}-${event.at}-${index}`} className="flex gap-3">
          <span className="mt-1.5 size-2 shrink-0 rounded-full bg-accent-400 shadow-[0_0_8px_rgb(45_212_191/0.6)]" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] text-ink-500">
              {portalEventLabels[event.kind]} · <time dateTime={event.at}>{formatDate(event.at)}</time>
            </p>
            <p className="truncate text-[14px] font-medium text-ink-950">
              {event.label}
              {event.amount !== null ? <span className="text-ink-500"> · {formatPounds(event.amount)}</span> : null}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
