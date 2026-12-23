import { AlertTriangle, ArrowRight, CalendarClock, CheckCircle2, Circle } from "lucide-react";
import Link from "next/link";
import { ActivityTimeline } from "@/components/admin/activity/ActivityTimeline";
import { Badge } from "@/components/ui/Badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { projectAlerts, projectTabHref } from "@/lib/projects";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { ProjectOverviewProps } from "@/types/admin";
import { ProgressBar } from "./ProgressBar";
import { LocalTime } from "@/components/ui/LocalTime";

const linkClasses = "inline-flex items-center gap-1 text-[13px] font-medium text-accent-700 hover:underline";

/** The workspace's first tab: four figures, what needs attention, milestones, the next meetings and the latest changes. */
export function ProjectOverview({ project, summary, milestones, meetings, activity }: ProjectOverviewProps) {
  const alerts = projectAlerts(project, summary);
  const deadline = summary.nextMilestone?.dueDate ? summary.nextMilestone : project.dueDate ? { title: "Project due", dueDate: project.dueDate } : null;
  const upcoming = meetings.filter((meeting) => meeting.status === "scheduled" && new Date(meeting.endsAt) >= new Date()).slice(0, 3);

  const figures = [
    {
      label: "Progress",
      value: `${project.progress}%`,
      extra: (
        <>
          <ProgressBar value={project.progress} label="Project progress" className="mt-3" />
          <p className="mt-1.5 text-xs text-ink-500">{summary.milestones ? "Moves as milestones are done" : "Add milestones to track it"}</p>
        </>
      ),
    },
    { label: "Next deadline", value: deadline ? formatDate(deadline.dueDate) : "—", extra: deadline ? <p className="mt-1 truncate text-xs text-ink-500">{deadline.title}</p> : null },
    {
      label: "Waiting on the client",
      value: String(summary.awaitingApproval),
      extra: <p className="mt-1 text-xs text-ink-500">{summary.awaitingApproval === 1 ? "deliverable to approve" : "deliverables to approve"}</p>,
    },
    {
      label: "Inbox",
      value: String(summary.awaitingReply),
      extra: (
        <p className={cn("mt-1 text-xs", summary.awaitingReply ? "font-medium text-warning-700" : "text-ink-500")}>
          {summary.awaitingReply === 1 ? "conversation waiting for us" : "conversations waiting for us"}
        </p>
      ),
    },
  ];

  return (
    <div className="grid gap-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {figures.map((figure) => (
          <Card key={figure.label} className="px-5 py-4">
            <p className="text-[13px] text-ink-500">{figure.label}</p>
            <p className="mt-1 font-display text-2xl font-semibold text-ink-950 tabular-nums">{figure.value}</p>
            {figure.extra}
          </Card>
        ))}
      </div>

      {alerts.length ? (
        <Card>
          <CardHeader title="Needs attention" />
          <CardBody className="p-0">
            <ul className="divide-y divide-line">
              {alerts.map((alert) => (
                <li key={alert.label}>
                  <Link href={alert.href} scroll={false} className="flex items-center gap-3 px-5 py-3 text-sm text-ink-900 transition-colors hover:bg-ink-50">
                    <AlertTriangle className={cn("size-4 shrink-0", alert.tone === "danger" ? "text-danger-600" : alert.tone === "warning" ? "text-warning-600" : "text-accent-600")} aria-hidden="true" />
                    <span className="flex-1">{alert.label}</span>
                    <ArrowRight className="size-4 text-ink-400" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Milestones"
            description={summary.milestones ? `${summary.milestonesDone} of ${summary.milestones} done` : undefined}
            actions={
              <Link href={projectTabHref(project.id, "board")} scroll={false} className={linkClasses}>
                All <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            }
          />
          <CardBody>
            {milestones.length ? (
              <>
                <ProgressBar value={(summary.milestonesDone / Math.max(summary.milestones, 1)) * 100} label="Milestones done" className="mb-4" />
                <ol className="grid gap-2.5">
                  {milestones.slice(0, 6).map((milestone) => (
                    <li key={milestone.id} className="flex items-center gap-2.5 text-sm">
                      {milestone.completedAt ? (
                        <CheckCircle2 className="size-4 shrink-0 text-success-600" aria-label="Done" />
                      ) : (
                        <Circle className={cn("size-4 shrink-0", milestone.overdue ? "text-danger-500" : "text-ink-300")} aria-label={milestone.overdue ? "Overdue" : "Open"} />
                      )}
                      <span className={cn("min-w-0 flex-1 truncate", milestone.completedAt ? "text-ink-500" : "text-ink-900")}>{milestone.title}</span>
                      <span className={cn("shrink-0 text-xs tabular-nums", milestone.overdue ? "font-medium text-danger-600" : "text-ink-500")}>
                        <LocalTime value={milestone.completedAt ?? milestone.dueDate} format="date" />
                      </span>
                    </li>
                  ))}
                </ol>
              </>
            ) : (
              <p className="text-sm text-ink-500">No milestones yet.</p>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Upcoming meetings"
            actions={
              <Link href={projectTabHref(project.id, "meetings")} scroll={false} className={linkClasses}>
                All <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            }
          />
          <CardBody>
            {upcoming.length ? (
              <ul className="grid gap-3">
                {upcoming.map((meeting) => (
                  <li key={meeting.id} className="flex items-center gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent-500/10 text-accent-600" aria-hidden="true">
                      <CalendarClock className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink-900">{meeting.title}</span>
                      <span className="block text-xs text-ink-500"><LocalTime value={meeting.startsAt} withZone /></span>
                    </span>
                    {meeting.clientBooked ? <Badge tone="accent">Client booked</Badge> : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-500">Nothing booked.</p>
            )}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Recent activity"
          actions={
            <Link href={projectTabHref(project.id, "people")} scroll={false} className={linkClasses}>
              Full history <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          }
        />
        <CardBody>
          <ActivityTimeline entries={activity} empty="Nothing has happened on this project yet." />
        </CardBody>
      </Card>
    </div>
  );
}
