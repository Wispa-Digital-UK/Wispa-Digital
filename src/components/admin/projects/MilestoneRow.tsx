import { EyeOff, Pencil, Trash2 } from "lucide-react";
import { deleteMilestoneAction, setMilestoneDoneAction, updateMilestoneAction } from "@/app/admin/(shell)/projects/actions";
import { ActionButton, FlagToggle } from "@/components/admin/row-actions";
import { Badge } from "@/components/ui/Badge";
import { LocalTime } from "@/components/ui/LocalTime";
import { formatDate } from "@/lib/dates";
import type { MilestoneRowProps } from "@/types/admin";
import { FormDialog } from "./FormDialog";
import { MilestoneFields } from "./MilestoneFields";
import { ProgressBar } from "./ProgressBar";

/** One milestone: tick it done, edit or delete it, and its tasks' progress. */
export function MilestoneRow({ milestone, canEdit }: MilestoneRowProps) {
  const done = Boolean(milestone.completedAt);
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      {canEdit ? (
        <FlagToggle checked={done} action={setMilestoneDoneAction.bind(null, milestone.id)} label={`Done: ${milestone.title}`} notify />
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
    </div>
  );
}
