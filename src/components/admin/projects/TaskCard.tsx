import { CalendarDays, Flag, ListChecks } from "lucide-react";
import { taskPriorityLabels, taskPriorityTags, taskStages } from "@/config/projects";
import { checklistCount } from "@/lib/projects";
import { initials } from "@/lib/text";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { TaskCardProps } from "@/types/admin";

const tag = "inline-flex h-6 items-center gap-1 rounded-md px-1.25 font-medium ring-1 ring-inset [&_svg]:size-3";

/** One task on the board: title, labels and what's due, with an overdue one edged in red. Clicking opens it. */
export function TaskCard({ task, dragging, onOpen }: TaskCardProps) {
  const stage = taskStages[task.status];
  const checklist = checklistCount(task.checklist);
  return (
    <button
      type="button"
      onClick={onOpen}
      draggable={false}
      className={cn(
        "group relative block w-full rounded-xl border bg-card p-3.5 text-left shadow-[0_1px_2px_rgb(0_0_0/0.05)] transition-[translate,border-color,box-shadow] duration-200 ease-out hover:-translate-y-0.5 focus-visible:outline-offset-2",
        task.overdue ? "border-danger-500/40" : "border-ink-950/[0.08]",
        stage.glow,
        dragging && "rotate-[1.5deg] opacity-60",
      )}
    >
      <p className={cn("text-sm leading-5 text-ink-950", task.status === "done" ? "text-ink-500 line-through" : "font-medium")}>{task.title}</p>
      {task.labels.length ? (
        <p className="mt-2 flex flex-wrap gap-1">
          {task.labels.map((label) => (
            <span key={label} className="rounded bg-ink-950/[0.04] px-1.5 py-0.5 text-[10.5px] font-medium text-ink-600">
              {label}
            </span>
          ))}
        </p>
      ) : null}
      <div className="mt-3 flex flex-wrap items-center gap-1 text-[11px]">
        {task.dueDate ? (
          <span className={cn(tag, task.overdue ? "bg-danger-50 text-danger-600 ring-danger-600/20" : "bg-ink-950/[0.03] text-ink-600 ring-ink-950/[0.06]")}>
            <CalendarDays aria-hidden="true" />
            <span className="sr-only">{task.overdue ? "Overdue, was due" : "Due"}</span>
            {formatDate(task.dueDate)}
          </span>
        ) : null}
        {task.priority !== "medium" ? (
          <span className={cn(tag, taskPriorityTags[task.priority])}>
            <Flag aria-hidden="true" />
            {taskPriorityLabels[task.priority]}
            <span className="sr-only">priority</span>
          </span>
        ) : null}
        {checklist ? (
          <span className={cn(tag, "bg-ink-950/[0.03] text-ink-600 ring-ink-950/[0.06]")}>
            <ListChecks aria-hidden="true" />
            <span className="sr-only">Checklist</span>
            {checklist}
          </span>
        ) : null}
        {task.milestoneTitle ? <span className="max-w-32 truncate text-ink-500">{task.milestoneTitle}</span> : null}
        {task.assigneeName ? (
          <span title={task.assigneeName} className={cn("ml-auto grid size-6 place-items-center rounded-full bg-linear-to-br text-[10px] font-semibold text-night", stage.avatar)}>
            {initials(task.assigneeName)}
            <span className="sr-only">Assigned to {task.assigneeName}</span>
          </span>
        ) : null}
      </div>
    </button>
  );
}
