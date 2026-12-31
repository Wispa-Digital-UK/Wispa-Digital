import { moveMilestoneAction } from "@/app/admin/(shell)/projects/actions";
import { SortableList } from "@/components/admin/SortableList";
import type { MilestoneListProps } from "@/types/admin";
import type { Milestone } from "@/types/models/projects";
import { MilestoneRow } from "./MilestoneRow";
import { MilestoneTabs } from "./MilestoneTabs";

/** A project's milestones in order, the finished ones on a tab of their own. Drag one to move it. */
export function MilestoneList({ milestones, canEdit }: MilestoneListProps) {
  if (!milestones.length) return <p className="text-sm text-ink-500">No milestones yet. Add the big steps the client will recognise: kickoff, design, build, launch.</p>;

  const tab = (rows: Milestone[], empty: string) => ({
    count: rows.length,
    list: rows.length ? (
      <SortableList
        items={rows.map((milestone) => ({ id: milestone.id, label: milestone.title, content: <MilestoneRow milestone={milestone} canEdit={canEdit} /> }))}
        action={moveMilestoneAction}
        canMove={canEdit}
        className="divide-y divide-line"
        itemClassName="bg-card py-3.5 data-dragging:rounded-xl data-dragging:border-transparent data-dragging:shadow-lift data-dragging:ring-1 data-dragging:ring-accent-500"
      />
    ) : (
      <p className="py-2 text-sm text-ink-500">{empty}</p>
    ),
  });

  return (
    <MilestoneTabs
      open={tab(milestones.filter((milestone) => !milestone.completedAt), "Every milestone is done.")}
      done={tab(milestones.filter((milestone) => milestone.completedAt), "Nothing is done yet. Tick a milestone and it moves here.")}
    />
  );
}
