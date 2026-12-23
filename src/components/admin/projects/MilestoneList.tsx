import { ArrowDown, ArrowUp, EyeOff, Pencil, Trash2 } from "lucide-react";
import { deleteMilestoneAction, moveMilestoneAction, setMilestoneDoneAction, updateMilestoneAction } from "@/app/admin/(shell)/projects/actions";
import { ActionButton, FlagToggle } from "@/components/admin/row-actions";
import { Badge } from "@/components/ui/Badge";
import { formatDate } from "@/lib/dates";
import type { MilestoneListProps } from "@/types/admin";
import { FormDialog } from "./FormDialog";
import { MilestoneFields } from "./MilestoneFields";
import { ProgressBar } from "./ProgressBar";
import { LocalTime } from "@/components/ui/LocalTime";

/** A project's milestones in order: tick one done, move it up or down, edit or delete it. Each shows its tasks' progress. */
export function MilestoneList({ milestones, canEdit }: MilestoneListProps) {
  if (!milestones.length) return <p className="text-sm text-ink-500">No milestones yet. Add the big steps the client will recognise: kickoff, design, build, launch.</p>;
  return (
    <ol className="divide-y divide-line">
      {milestones.map((milestone, index) => {
        const done = Boolean(milestone.completedAt);
        return (
          <li key={milestone.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3.5 first:pt-0 last:pb-0">
            {canEdit ? (
              <FlagToggle checked={done} action={setMilestoneDoneAction.bind(null, milestone.id)} label={`Done: ${milestone.title}`} />
            ) : (
              <Badge tone={done ? "success" : "neutral"}>{done ? "Done" : "Open"}</Badge>
            )}
            <div className="min-w-48 flex-1">
              <p className={done ? "text-sm text-ink-500 line-through" : "text-sm font-medium text-ink-950"}>{milestone.title}</p>
              {milestone.description ? <p className="mt-0.5 line-clamp-2 text-[13px] whitespace-pre-line text-ink-600">{milestone.description}</p> : null}
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-ink-500">
                {done ? (
                  <span>Done <LocalTime value={milestone.completedAt} format="date" /></span>
                ) : (
                  <span className={milestone.overdue ? "font-medium text-danger-600" : undefined}>
                    {milestone.dueDate ? `${milestone.overdue ? "Was due" : "Due"} ${formatDate(milestone.dueDate)}` : "No date"}
                  </span>
                )}
                {milestone.clientVisible ? null : (
                  <span className="inline-flex items-center gap-1">
                    <EyeOff className="size-3" aria-hidden="true" /> Team only
                  </span>
                )}
              </p>
            </div>
            {milestone.tasks ? (
              <div className="w-36">
                <p className="mb-1 text-right text-[11px] text-ink-500 tabular-nums">
                  {milestone.tasksDone}/{milestone.tasks} tasks
                </p>
                <ProgressBar value={(milestone.tasksDone / milestone.tasks) * 100} label={`${milestone.title}: tasks done`} />
              </div>
            ) : null}
            {canEdit ? (
              <div className="flex shrink-0 items-center gap-1">
                <ActionButton action={moveMilestoneAction.bind(null, milestone.id, "up")} variant="ghost" size="sm" ariaLabel={`Move ${milestone.title} up`} className={index === 0 ? "invisible" : undefined}>
                  <ArrowUp aria-hidden="true" />
                </ActionButton>
                <ActionButton
                  action={moveMilestoneAction.bind(null, milestone.id, "down")}
                  variant="ghost"
                  size="sm"
                  ariaLabel={`Move ${milestone.title} down`}
                  className={index === milestones.length - 1 ? "invisible" : undefined}
                >
                  <ArrowDown aria-hidden="true" />
                </ActionButton>
                <FormDialog
                  action={updateMilestoneAction.bind(null, milestone.id)}
                  title="Edit milestone"
                  submitLabel="Save milestone"
                  trigger={<Pencil aria-hidden="true" />}
                  triggerLabel={`Edit ${milestone.title}`}
                  triggerVariant="ghost"
                  triggerSize="sm"
                >
                  <MilestoneFields milestone={milestone} />
                </FormDialog>
                <ActionButton
                  action={deleteMilestoneAction.bind(null, milestone.id)}
                  variant="ghost"
                  size="sm"
                  ariaLabel={`Delete ${milestone.title}`}
                  confirm={{ title: `Delete “${milestone.title}”?`, body: "Its tasks stay on the board, just without a milestone.", confirmLabel: "Delete" }}
                >
                  <Trash2 aria-hidden="true" />
                </ActionButton>
              </div>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
