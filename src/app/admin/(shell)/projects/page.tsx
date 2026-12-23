import { FolderInput, MessageSquare, Plus, Search, X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { DataTable, RecordCell } from "@/components/admin/data-table";
import { FilterTabs } from "@/components/admin/FilterTabs";
import { ProgressBar } from "@/components/admin/projects/ProgressBar";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { Card } from "@/components/ui/card";
import { projectStatusLabels, projectStatusTones } from "@/config/portal";
import { projectAttentionLabels, projectHealthHints, projectHealthLabels, projectHealthTones } from "@/config/projects";
import { can } from "@/lib/permissions";
import { projectTabHref } from "@/lib/projects";
import { requirePermission } from "@/lib/session";
import { buttonClasses } from "@/lib/ui-classes";
import { listHref, singleParams } from "@/lib/url";
import { formatDate } from "@/lib/dates";
import { parsePage } from "@/lib/utils";
import { projectFiltersSchema } from "@/lib/validations/projects";
import { countUnassignedThreads } from "@/services/client-messages";
import { countProjects, listProjects } from "@/services/projects";
import { PROJECT_STATUSES, type ProjectStatus } from "@/types/models/portal";

export const metadata: Metadata = { title: "Projects" };

export default async function ProjectsPage({ searchParams }: PageProps<"/admin/projects">) {
  const actor = await requirePermission("projects:view");
  const params = singleParams(await searchParams);
  const filters = projectFiltersSchema.parse(params);
  const page = parsePage(params.page);
  const [result, counts, unassigned] = await Promise.all([
    listProjects(actor, filters, page),
    countProjects(actor, filters),
    can(actor, "messages:view") ? countUnassignedThreads(actor) : null,
  ]);

  const href = (status?: ProjectStatus, p?: number) => listHref("/admin/projects", { ...filters, status, page: p });

  return (
    <>
      <AdminPageHeader
        title="Projects"
        description="Every piece of client work in one place. Open a project for its board, files, meetings, inbox and people."
        stats={[
          { label: "active", value: counts.active, tone: "success" },
          { label: "planning", value: counts.planning },
          { label: "on hold", value: counts.on_hold, tone: "warning" },
        ]}
        actions={
          <>
            {unassigned?.all ? (
              <Link href="/admin/messages?show=unassigned" className={buttonClasses("secondary")}>
                <FolderInput aria-hidden="true" /> {unassigned.all} without a project
              </Link>
            ) : null}
            {can(actor, "projects:create") ? (
              <Link href={filters.client ? `/admin/projects/new?client=${filters.client}` : "/admin/projects/new"} className={buttonClasses("primary")}>
                <Plus aria-hidden="true" /> New project
              </Link>
            ) : null}
          </>
        }
      />
      <Card className="overflow-hidden">
        <DataTable
          caption="Projects"
          title="Projects"
          rows={result.items}
          rowKey={(project) => project.id}
          searchText={(project) => `${project.name} ${project.clientName}`}
          serverPage={{ total: result.total, offset: (result.page - 1) * result.pageSize }}
          filters={
            <>
              <FilterTabs
                label="Filter projects by status"
                tabs={[
                  { label: `All ${counts.all}`, href: href(), active: !filters.status },
                  ...PROJECT_STATUSES.map((status) => ({ label: `${projectStatusLabels[status]} ${counts[status]}`, href: href(status), active: filters.status === status })),
                ]}
              />
              {filters.attention ? (
                <p className="flex flex-wrap items-center gap-2 border-b border-line bg-accent-50/60 px-4 py-2.5 text-[13px] text-ink-700 sm:px-5">
                  Showing projects {projectAttentionLabels[filters.attention]}.
                  <Link href={listHref("/admin/projects", { ...filters, attention: undefined })} className="inline-flex items-center gap-1 font-medium text-accent-700 hover:underline">
                    <X className="size-3.5" aria-hidden="true" /> Show all
                  </Link>
                </p>
              ) : null}
              <form action="/admin/projects" className="flex flex-wrap gap-2 border-b border-line px-4 py-3 sm:px-5">
                {filters.status ? <input type="hidden" name="status" value={filters.status} /> : null}
                {filters.client ? <input type="hidden" name="client" value={filters.client} /> : null}
                {filters.attention ? <input type="hidden" name="attention" value={filters.attention} /> : null}
                <div className="relative min-w-56 flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
                  <Input name="q" type="search" defaultValue={filters.q} placeholder="Search project or client" aria-label="Search projects" className="pl-9" />
                </div>
                <button type="submit" className={buttonClasses("secondary", "md")}>
                  Search
                </button>
                {filters.client ? (
                  <Link href={listHref("/admin/projects", { ...filters, client: undefined })} className={buttonClasses("ghost", "md")}>
                    All clients
                  </Link>
                ) : null}
              </form>
            </>
          }
          empty={
            <EmptyState
              title={filters.attention ? "Nothing waiting here" : filters.q || filters.status || filters.client ? "No projects match" : "No projects yet"}
              description={filters.attention ? "No project needs this right now." : "Start one for a client: it gets a workspace with a board, files, meetings and its own inbox."}
              action={
                can(actor, "projects:create") ? (
                  <Link href="/admin/projects/new" className={buttonClasses("secondary")}>
                    New project
                  </Link>
                ) : undefined
              }
            />
          }
          footer={<Pagination page={result.page} pageSize={result.pageSize} total={result.total} hrefFor={(p) => href(filters.status, p)} />}
          columns={[
            {
              key: "project",
              header: "Project",
              sortValue: (project) => project.name,
              cell: (project) => <RecordCell title={project.name} subtitle={project.clientName} href={`/admin/projects/${project.id}`} />,
            },
            {
              key: "status",
              header: "Status",
              sortValue: (project) => project.status,
              cell: (project) => (
                <Badge tone={projectStatusTones[project.status]} dot>
                  {projectStatusLabels[project.status]}
                </Badge>
              ),
            },
            {
              key: "health",
              header: "Health",
              hideBelow: "md",
              sortValue: (project) => project.health,
              cell: (project) =>
                project.health ? (
                  <span title={projectHealthHints[project.health]}>
                    <Badge tone={projectHealthTones[project.health]}>{projectHealthLabels[project.health]}</Badge>
                  </span>
                ) : (
                  <span className="text-ink-400">—</span>
                ),
            },
            {
              key: "progress",
              header: "Progress",
              hideBelow: "md",
              className: "w-40",
              sortValue: (project) => project.progress,
              cell: (project) => (
                <div className="flex items-center gap-2.5">
                  <ProgressBar value={project.progress} label={`${project.name} progress`} className="flex-1" />
                  <span className="w-9 text-right text-xs text-ink-600 tabular-nums">{project.progress}%</span>
                </div>
              ),
            },
            {
              key: "tasks",
              header: "Open tasks",
              align: "right",
              hideBelow: "lg",
              sortValue: (project) => project.openTasks,
              cell: (project) => (
                <span className="tabular-nums">
                  {project.openTasks}
                  {project.overdueTasks ? <span className="ml-1.5 text-xs font-medium text-danger-600">{project.overdueTasks} late</span> : null}
                </span>
              ),
            },
            {
              key: "inbox",
              header: "Inbox",
              align: "right",
              hideBelow: "lg",
              sortValue: (project) => project.unreadThreads,
              cell: (project) =>
                project.unreadThreads ? (
                  <Link href={projectTabHref(project.id, "inbox")} className="inline-flex items-center gap-1 text-xs font-medium text-accent-700 hover:underline">
                    <MessageSquare className="size-3.5" aria-hidden="true" /> {project.unreadThreads} unread
                  </Link>
                ) : (
                  <span className="text-ink-400">—</span>
                ),
            },
            {
              key: "due",
              header: "Due",
              hideBelow: "lg",
              cellClassName: "whitespace-nowrap text-ink-600",
              sortValue: (project) => project.dueDate,
              cell: (project) => formatDate(project.dueDate),
            },
          ]}
        />
      </Card>
    </>
  );
}
