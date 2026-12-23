import { ArrowDown, MessageSquare } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeliverableList } from "@/components/portal/DeliverableList";
import { MilestoneTimeline } from "@/components/portal/MilestoneTimeline";
import { NewThreadButton } from "@/components/portal/NewThreadButton";
import { NextMeetingCard } from "@/components/portal/NextMeetingCard";
import { PortalActivityList } from "@/components/portal/PortalActivityList";
import { PortalPageHeader } from "@/components/portal/PortalPageHeader";
import { ProgressRing } from "@/components/portal/ProgressRing";
import { ProjectTeam } from "@/components/portal/ProjectTeam";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { LocalTime } from "@/components/ui/LocalTime";
import { Card, CardHeader } from "@/components/ui/card";
import { projectStatusLabels, projectStatusTones } from "@/config/portal";
import { formatDate } from "@/lib/dates";
import { requireClientSession } from "@/lib/portal-auth";
import { portalCan } from "@/lib/portal-permissions";
import { dueSoon, projectHeadline } from "@/lib/portal-story";
import { buttonClasses } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import { idSchema } from "@/lib/validations/common";
import { getPortalProject } from "@/services/portal";

export const metadata: Metadata = { title: "Project" };

/**
 * One project, told as a story: where it is now, its milestones, what waits for the client, what's been delivered, the
 * team and the next meeting. Another client's project, a hidden one, or an id that isn't one, is a 404.
 */
export default async function PortalProjectPage({ params }: PageProps<"/portal/projects/[id]">) {
  const [actor, { id }] = await Promise.all([requireClientSession(), params]);
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) notFound();
  const project = await getPortalProject(actor, parsed.data);
  if (!project) notFound();

  const canApprove = portalCan(actor, "approvals");
  const showMilestones = portalCan(actor, "milestones");
  const waiting = project.deliverables.filter((deliverable) => deliverable.status === "awaiting_approval");
  const working = project.deliverables.filter((deliverable) => deliverable.status === "in_progress" || deliverable.status === "changes_requested");
  const delivered = project.deliverables.filter((deliverable) => deliverable.status === "approved");
  const current = showMilestones ? (project.milestones.find((milestone) => !milestone.completedAt) ?? null) : null;
  const milestonesDone = project.milestones.filter((milestone) => milestone.completedAt).length;
  const headline = projectHeadline({ status: project.status, progress: project.progress, current, waiting: canApprove ? waiting : [] });
  const finished = project.status === "completed" || project.status === "cancelled";

  return (
    <div className="space-y-6">
      <PortalPageHeader
        title={project.name}
        description={project.summary ?? undefined}
        back={{ href: "/portal/projects", label: "Projects" }}
        badge={
          <Badge tone={projectStatusTones[project.status]} dot>
            {projectStatusLabels[project.status]}
          </Badge>
        }
        actions={
          <>
            {canApprove && waiting.length ? (
              <Link href="#waiting" className={buttonClasses("primary")}>
                <ArrowDown aria-hidden="true" /> Review {waiting.length === 1 ? "1 item" : `${waiting.length} items`}
              </Link>
            ) : null}
            {portalCan(actor, "messages") ? (
              <>
                <NewThreadButton projects={[{ value: project.id, label: project.name }]} label="Ask a question" subject={`Question about ${project.name}`} variant="secondary" />
                <Link href={`/portal/messages?project=${project.id}`} className={buttonClasses("ghost")}>
                  <MessageSquare aria-hidden="true" /> Messages
                </Link>
              </>
            ) : null}
          </>
        }
      />

      <Card className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center">
        <ProgressRing value={project.progress} label={`${project.name} progress`} />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold tracking-wide text-accent-700 uppercase">What&rsquo;s happening now</p>
          <p className="mt-1 font-display text-[17px] leading-7 font-semibold text-ink-950">{headline}</p>
          <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
            <div>
              <dt className="text-xs text-ink-500">Started</dt>
              <dd className="mt-0.5 text-sm font-medium text-ink-950">{project.startDate ? formatDate(project.startDate) : "Not yet"}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-500">Due</dt>
              <dd className={cn("mt-0.5 text-sm font-medium", !finished && dueSoon(project.dueDate) ? "text-warning-700" : "text-ink-950")}>
                {project.dueDate ? formatDate(project.dueDate) : "To be agreed"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-500">{showMilestones ? "Milestones" : "Approved"}</dt>
              <dd className="mt-0.5 text-sm font-medium text-ink-950">
                {showMilestones ? `${milestonesDone} of ${project.milestones.length} done` : `${delivered.length} of ${project.deliverables.length}`}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-500">Last update</dt>
              <dd className="mt-0.5 text-sm font-medium text-ink-950">
                <LocalTime value={project.updatedAt} format="relative" />
              </dd>
            </div>
          </dl>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          {waiting.length ? (
            <Card id="waiting" className="scroll-mt-24 border-accent-400/40 ring-1 ring-accent-400/20">
              <CardHeader
                title={canApprove ? "Waiting on you" : "Ready for review"}
                description={canApprove ? "Have a look, then approve it or tell us what to change." : "Someone at your company with approval rights can sign these off."}
              />
              <DeliverableList deliverables={waiting} canRespond={canApprove} className="p-4" />
            </Card>
          ) : null}

          {showMilestones ? (
            <Card>
              <CardHeader title="The plan" description="Every milestone of the project, and where we are now." />
              <MilestoneTimeline milestones={project.milestones} />
            </Card>
          ) : null}

          {working.length ? (
            <Card>
              <CardHeader title="What we're working on" description="Work in hand, including anything you asked us to change." />
              <DeliverableList deliverables={working} canRespond={canApprove} className="p-4" />
            </Card>
          ) : null}

          <Card>
            <CardHeader title="What's been delivered" description="Work you've approved, ready to download any time." />
            {delivered.length ? (
              <DeliverableList deliverables={delivered} canRespond={canApprove} className="p-4" />
            ) : (
              <EmptyState title="Nothing delivered yet" description="Once you approve a piece of work, it lands here with its files." />
            )}
          </Card>
        </div>

        <div className="space-y-6">
          {portalCan(actor, "meetings") ? <NextMeetingCard meeting={project.nextMeeting} /> : null}
          <Card>
            <CardHeader title="Your team" description="The people making it happen." />
            <ProjectTeam team={project.team} />
          </Card>
          <Card>
            <CardHeader title="Recent activity" />
            <PortalActivityList events={project.activity} />
          </Card>
        </div>
      </div>
    </div>
  );
}
