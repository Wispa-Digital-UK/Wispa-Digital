import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { deliverableStatusLabels, deliverableStatusTones } from "@/config/portal";
import { formatDate } from "@/lib/utils";
import type { DeliverableListProps } from "@/types/portal";

/** A project's deliverables: what each is, where it stands and when it's due. */
export function DeliverableList({ deliverables }: DeliverableListProps) {
  if (deliverables.length === 0) {
    return <EmptyState title="No deliverables yet" description="What we hand over on this project will show here." />;
  }
  return (
    <ul className="divide-y divide-line">
      {deliverables.map((deliverable) => (
        <li key={deliverable.id} className="flex flex-wrap items-start gap-x-4 gap-y-2 px-5 py-4">
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-semibold text-ink-950">{deliverable.title}</p>
            {deliverable.description ? <p className="mt-1 text-[13px] leading-6 text-ink-600">{deliverable.description}</p> : null}
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <Badge tone={deliverableStatusTones[deliverable.status]} dot>
              {deliverableStatusLabels[deliverable.status]}
            </Badge>
            {deliverable.dueDate ? <span className="text-xs text-ink-500">Due {formatDate(deliverable.dueDate)}</span> : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
