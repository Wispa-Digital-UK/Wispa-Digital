import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { projectStatusLabels, projectStatusTones } from "@/config/portal";
import { formatDate } from "@/lib/dates";
import type { ProjectProgressListProps } from "@/types/portal";
import { ProgressBar } from "./ProgressBar";

/** The client's projects with their status, progress and due date; each opens its own page. */
export function ProjectProgressList({ projects }: ProjectProgressListProps) {
  if (projects.length === 0) {
    return <EmptyState title="No projects yet" description="Once work starts, each project shows here with its progress and dates." />;
  }
  return (
    <ul className="divide-y divide-line">
      {projects.map((project) => (
        <li key={project.id}>
          <Link href={`/portal/projects/${project.id}`} className="group flex flex-col gap-3 px-5 py-4 transition-colors duration-150 hover:bg-paper/60">
            <div className="flex flex-wrap items-center gap-2">
              <p className="min-w-0 flex-1 truncate text-[14px] font-semibold text-ink-950">{project.name}</p>
              <Badge tone={projectStatusTones[project.status]} dot>
                {projectStatusLabels[project.status]}
              </Badge>
              <ArrowUpRight className="size-4 text-ink-300 transition-colors group-hover:text-ink-600" aria-hidden="true" />
            </div>
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <ProgressBar value={project.progress} label={`${project.name} progress`} />
              </div>
              <span className="w-10 text-right text-[13px] font-semibold text-ink-900 tabular-nums">{project.progress}%</span>
            </div>
            {project.dueDate ? <p className="text-xs text-ink-500">Due {formatDate(project.dueDate)}</p> : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}
