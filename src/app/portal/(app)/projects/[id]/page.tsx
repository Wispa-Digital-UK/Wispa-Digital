import { MessageSquare } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeliverableList } from "@/components/portal/DeliverableList";
import { LatestProgress } from "@/components/portal/LatestProgress";
import { MilestoneList } from "@/components/portal/MilestoneList";
import { PortalPageHeader } from "@/components/portal/PortalPageHeader";
import { ProgressBar } from "@/components/portal/ProgressBar";
import { ProjectTeam } from "@/components/portal/ProjectTeam";
import { Badge } from "@/components/ui/Badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { projectStatusLabels, projectStatusTones } from "@/config/portal";
import { requireClientSession } from "@/lib/portal-auth";
import { portalCan } from "@/lib/portal-permissions";
import { buttonClasses } from "@/lib/ui-classes";
import { formatDate } from "@/lib/dates";
import { idSchema } from "@/lib/validations/common";
import { getPortalProject } from "@/services/portal";

export const metadata: Metadata = { title: "Project" };

/** One project. Another client's project, a hidden one, or an id that isn't one, is a 404: nothing says it exists. */
export default async function PortalProjectPage({ params }: PageProps<"/portal/projects/[id]">) {
  const [actor, { id }] = await Promise.all([requireClientSession(), params]);
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) notFound();
  const project = await getPortalProject(actor, parsed.data);
  if (!project) notFound();
  const approved = project.deliverables.filter((deliverable) => deliverable.status === "approved").length;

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
          portalCan(actor, "messages") ? (
            <Link href={`/portal/messages?project=${project.id}`} className={buttonClasses("secondary")}>
              <MessageSquare aria-hidden="true" /> Messages
            </Link>
          ) : null
        }
      />

      <Card>
        <CardBody className="grid gap-5 sm:grid-cols-3">
          <div className="sm:col-span-3">
            <div className="mb-2 flex items-baseline justify-between">
              <p className="text-[13px] font-medium text-ink-600">Progress</p>
              <p className="font-display text-xl font-semibold text-ink-950 tabular-nums">{project.progress}%</p>
            </div>
            <ProgressBar value={project.progress} label={`${project.name} progress`} />
          </div>
          <div>
            <p className="text-xs text-ink-500">Started</p>
            <p className="mt-0.5 text-sm font-medium text-ink-950">{project.startDate ? formatDate(project.startDate) : "Not yet"}</p>
          </div>
          <div>
            <p className="text-xs text-ink-500">Due</p>
            <p className="mt-0.5 text-sm font-medium text-ink-950">{project.dueDate ? formatDate(project.dueDate) : "To be agreed"}</p>
          </div>
          <div>
            <p className="text-xs text-ink-500">Deliverables</p>
            <p className="mt-0.5 text-sm font-medium text-ink-950">
              {approved} of {project.deliverables.length} approved
            </p>
          </div>
        </CardBody>
      </Card>

      <LatestProgress latest={project.latest} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader title="Deliverables" description="What we hand over on this project. Review and approve it here." />
          <DeliverableList deliverables={project.deliverables} canRespond={portalCan(actor, "approvals")} />
        </Card>
        <div className="space-y-6">
          {portalCan(actor, "milestones") ? (
            <Card>
              <CardHeader title="Milestones" description="The steps of the project." />
              <MilestoneList milestones={project.milestones} />
            </Card>
          ) : null}
          <Card>
            <CardHeader title="Your team" />
            <ProjectTeam team={project.team} />
          </Card>
        </div>
      </div>
    </div>
  );
}
