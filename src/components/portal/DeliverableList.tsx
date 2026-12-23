import { EmptyState } from "@/components/ui/EmptyState";
import { cn } from "@/lib/utils";
import type { DeliverableListProps } from "@/types/portal";
import { DeliverableCard } from "./DeliverableCard";

/**
 * Deliverables as a grid of cards. The grid follows the room it has, not the screen: two across on the Deliverables
 * page, one in a project's narrower column.
 */
export function DeliverableList({ deliverables, showProject = false, canRespond, className }: DeliverableListProps) {
  if (deliverables.length === 0) {
    return <EmptyState title="No deliverables yet" description="When we share work with you, it shows here, ready for you to review." />;
  }
  return (
    <div className={cn("@container", className)}>
      <ul className="grid gap-5 @3xl:grid-cols-2 @7xl:grid-cols-3">
        {deliverables.map((deliverable) => (
          <DeliverableCard key={deliverable.id} deliverable={deliverable} showProject={showProject} canRespond={canRespond} />
        ))}
      </ul>
    </div>
  );
}
