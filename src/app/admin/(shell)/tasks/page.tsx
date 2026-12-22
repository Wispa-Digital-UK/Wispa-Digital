import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { FilterTabs } from "@/components/admin/FilterTabs";
import { TaskList } from "@/components/admin/projects/TaskList";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { Card } from "@/components/ui/card";
import { taskPriorityLabels } from "@/config/projects";
import { requirePermission } from "@/lib/session";
import { listHref, singleParams } from "@/lib/url";
import { parsePage } from "@/lib/utils";
import { taskFiltersSchema } from "@/lib/validations/projects";
import { listTasks } from "@/services/tasks";
import { TASK_PRIORITIES } from "@/types/models/projects";
import type { ListQuery } from "@/types/admin";

export const metadata: Metadata = { title: "Tasks" };

/** Tasks across every project: open ones by due date (or done ones, latest first). A row opens its project's board. */
export default async function TasksPage({ searchParams }: PageProps<"/admin/tasks">) {
  const actor = await requirePermission("tasks:view");
  const params = singleParams(await searchParams);
  const filters = taskFiltersSchema.parse(params);
  const done = params.done === "1";
  const page = parsePage(params.page);
  const result = await listTasks(actor, filters, done, page);

  const href = (next: ListQuery) => listHref("/admin/tasks", { project: filters.project, ...next });
  const current: ListQuery = { assignee: filters.assignee, priority: filters.priority, overdue: filters.overdue, done: done ? "1" : undefined };

  return (
    <>
      <AdminPageHeader title="Tasks" description="Everything the team has to do, across every project. Overdue tasks are marked in red; open one to work on it on its project's board." />
      <Card className="overflow-hidden">
        <TaskList
          title={done ? "Done tasks" : "Open tasks"}
          tasks={result.items}
          showProject
          serverPage={{ total: result.total, offset: (result.page - 1) * result.pageSize }}
          filters={
            <>
              <FilterTabs
                label="Which tasks"
                tabs={[
                  { label: "All open", href: href({}), active: !done && !filters.assignee && !filters.overdue && !filters.priority },
                  { label: "Mine", href: href({ assignee: "me" }), active: !done && filters.assignee === "me" && !filters.overdue && !filters.priority },
                  { label: "Overdue", href: href({ overdue: "1" }), active: !done && Boolean(filters.overdue) },
                  { label: "Done", href: href({ done: "1", assignee: filters.assignee }), active: done },
                ]}
              />
              {done ? null : (
                <FilterTabs
                  label="Priority"
                  tabs={[
                    { label: "Any priority", href: href({ ...current, priority: undefined }), active: !filters.priority },
                    ...[...TASK_PRIORITIES].reverse().map((priority) => ({ label: taskPriorityLabels[priority], href: href({ ...current, priority }), active: filters.priority === priority })),
                  ]}
                />
              )}
            </>
          }
          empty={
            <EmptyState
              title={done ? "Nothing done yet" : filters.assignee || filters.overdue || filters.priority ? "No tasks match" : "No open tasks"}
              description="Tasks are added on each project's board."
            />
          }
          footer={<Pagination page={result.page} pageSize={result.pageSize} total={result.total} hrefFor={(p) => href({ ...current, page: p })} />}
        />
      </Card>
    </>
  );
}
