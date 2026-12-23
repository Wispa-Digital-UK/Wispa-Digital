import { DataTable, RecordCell } from "@/components/admin/data-table";
import { taskPriorityLabels, taskPriorityTags, taskStages } from "@/config/projects";
import { projectTabHref } from "@/lib/projects";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { TaskListProps } from "@/types/admin";
import { TASK_PRIORITIES, TASK_STATUSES } from "@/types/models/projects";

const chip = "inline-flex h-6 items-center rounded-md px-2 text-[11.5px] font-medium whitespace-nowrap ring-1 ring-inset";

/** Tasks as a table: on a project's Tasks tab (list view) and across every project. A row opens its task on the board. */
export function TaskList({ tasks, title, showProject, empty, filters, footer, serverPage }: TaskListProps) {
  return (
    <DataTable
      caption={title}
      title={title}
      rows={tasks}
      rowKey={(task) => task.id}
      searchText={(task) => `${task.title} ${task.labels.join(" ")} ${task.projectName} ${task.assigneeName ?? ""}`}
      rowClassName={(task) => (task.overdue ? "bg-danger-50/40" : undefined)}
      serverPage={serverPage}
      filters={filters}
      empty={empty}
      footer={footer}
      columns={[
        {
          key: "task",
          header: "Task",
          sortValue: (task) => task.title,
          cell: (task) => (
            <RecordCell
              title={task.title}
              subtitle={showProject ? `${task.projectName} · ${task.clientName}` : (task.milestoneTitle ?? (task.labels.join(", ") || undefined))}
              href={projectTabHref(task.projectId, "board", { task: task.id })}
            />
          ),
        },
        {
          key: "status",
          header: "Status",
          sortValue: (task) => TASK_STATUSES.indexOf(task.status),
          cell: (task) => <span className={cn(chip, taskStages[task.status].chip)}>{taskStages[task.status].label}</span>,
        },
        {
          key: "priority",
          header: "Priority",
          hideBelow: "md",
          sortValue: (task) => TASK_PRIORITIES.indexOf(task.priority),
          cell: (task) => <span className={cn(chip, taskPriorityTags[task.priority])}>{taskPriorityLabels[task.priority]}</span>,
        },
        {
          key: "assignee",
          header: "Assignee",
          hideBelow: "md",
          cellClassName: "text-ink-600",
          sortValue: (task) => task.assigneeName,
          cell: (task) => task.assigneeName ?? "—",
        },
        {
          key: "due",
          header: "Due",
          cellClassName: "whitespace-nowrap",
          sortValue: (task) => task.dueDate,
          cell: (task) => (
            <span className={task.overdue ? "font-medium text-danger-600" : "text-ink-600"}>
              {formatDate(task.dueDate)}
              {task.overdue ? <span className="sr-only"> (overdue)</span> : null}
            </span>
          ),
        },
      ]}
    />
  );
}
