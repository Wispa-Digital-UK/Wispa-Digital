import { ArrowRight, CalendarClock, Flag } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { LocalTime } from "@/components/ui/LocalTime";
import { projectStatusLabels, projectStatusTones } from "@/config/portal";
import { dueClause, dueLabel, dueSoon } from "@/lib/portal-story";
import { cn } from "@/lib/utils";
import type { ProjectCardProps } from "@/types/portal";
import { ProgressBar } from "./ProgressBar";
import { TeamAvatars } from "./TeamAvatars";

/**
 * A project at a glance: status, progress and milestones done, what comes next and when, anything waiting for the
 * client's review, the team and when it last moved. The whole card opens the project; the review button sits above
 * that link so it isn't nested in it.
 */
export function ProjectCard({ project }: ProjectCardProps) {
  const { milestones, awaitingYou } = project;
  const next = milestones?.next ?? null;
  const due = next?.dueDate ?? (project.status === "completed" ? null : project.dueDate);
  return (
    <li className="group relative flex flex-col rounded-card border border-line bg-card p-5 shadow-soft transition duration-200 hover:-translate-y-0.5 hover:border-accent-400/40 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[15px] font-semibold text-ink-950">
            <Link
              href={`/portal/projects/${project.id}`}
              className="outline-none after:absolute after:inset-0 after:rounded-card focus-visible:after:ring-2 focus-visible:after:ring-accent-400"
            >
              {project.name}
            </Link>
          </h3>
          {project.summary ? <p className="mt-1 line-clamp-2 text-[13px] leading-5 text-ink-500">{project.summary}</p> : null}
        </div>
        <Badge tone={projectStatusTones[project.status]} dot>
          {projectStatusLabels[project.status]}
        </Badge>
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[13px]">
          <span className="text-ink-600">{milestones?.total ? `${milestones.done} of ${milestones.total} milestones done` : "Progress"}</span>
          <span className="font-semibold text-ink-950 tabular-nums">{project.progress}%</span>
        </div>
        <ProgressBar value={project.progress} label={`${project.name} progress`} />
      </div>

      {next || due ? (
        <div className="mt-4 space-y-1.5 text-[13px]">
          {next ? (
            <p className="flex items-start gap-2 text-ink-600">
              <Flag className="mt-0.5 size-3.5 shrink-0 text-accent-500" aria-hidden="true" />
              <span className="min-w-0">
                Next milestone: <span className="font-medium text-ink-950">{next.title}</span>
              </span>
            </p>
          ) : null}
          {due ? (
            <p className={cn("flex items-center gap-2", dueSoon(due) ? "font-medium text-warning-700" : "text-ink-500")}>
              <CalendarClock className="size-3.5 shrink-0" aria-hidden="true" />
              {next?.dueDate ? dueLabel(due) : `Project ${dueClause(due)}`}
            </p>
          ) : null}
        </div>
      ) : null}

      {awaitingYou ? (
        <Link
          href={`/portal/projects/${project.id}#waiting`}
          className="relative z-10 mt-4 flex min-h-11 items-center gap-3 rounded-xl border border-danger-600/25 bg-danger-50 px-3.5 py-2 text-[13px] font-medium text-danger-700 transition-colors hover:bg-danger-50/70"
        >
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-danger-600 text-[11px] font-semibold text-white tabular-nums">{awaitingYou}</span>
          <span className="flex-1">{awaitingYou === 1 ? "Item needs your approval" : "Items need your approval"}</span>
          <span className="inline-flex items-center gap-1 font-semibold">
            Review <ArrowRight className="size-4" aria-hidden="true" />
          </span>
        </Link>
      ) : null}

      <div className="mt-auto pt-5">
        <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
          <TeamAvatars names={project.team} />
          <p className="text-xs text-ink-500">
            Updated <LocalTime value={project.updatedAt} format="relative" />
          </p>
        </div>
      </div>
    </li>
  );
}
