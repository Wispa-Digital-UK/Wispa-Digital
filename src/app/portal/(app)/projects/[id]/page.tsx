import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeliverableList } from "@/components/portal/DeliverableList";
import { ProgressBar } from "@/components/portal/ProgressBar";
import { Badge } from "@/components/ui/Badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { projectStatusLabels, projectStatusTones } from "@/config/portal";
import { requireClientSession } from "@/lib/portal-auth";
import { formatDate } from "@/lib/utils";
import { idSchema } from "@/lib/validations/common";
import { getPortalProject } from "@/services/portal";

export const metadata: Metadata = { title: "Project" };

/** One project. Another client's project, or an id that isn't one, is a 404: nothing says it exists. */
export default async function PortalProjectPage({ params }: PageProps<"/portal/projects/[id]">) {
  const [actor, { id }] = await Promise.all([requireClientSession(), params]);
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) notFound();
  const project = await getPortalProject(actor, parsed.data);
  if (!project) notFound();

  return (
    <div className="space-y-6">
      <div>
        <Link href="/portal/projects" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-500 hover:text-ink-950">
          <ArrowLeft className="size-4" aria-hidden="true" /> Projects
        </Link>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="font-display text-[26px] font-semibold tracking-tight text-ink-950">{project.name}</h1>
          <Badge tone={projectStatusTones[project.status]} dot>
            {projectStatusLabels[project.status]}
          </Badge>
        </div>
        {project.summary ? <p className="mt-2 max-w-3xl text-sm leading-6 text-ink-600">{project.summary}</p> : null}
      </div>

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
              {project.deliverables.filter((deliverable) => deliverable.status === "approved").length} of {project.deliverables.length} approved
            </p>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Deliverables" description="What we hand over on this project." />
        <DeliverableList deliverables={project.deliverables} />
      </Card>
    </div>
  );
}
