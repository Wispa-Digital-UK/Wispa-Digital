import type { Metadata } from "next";
import { PortalPageHeader } from "@/components/portal/PortalPageHeader";
import { ProjectProgressList } from "@/components/portal/ProjectProgressList";
import { Card } from "@/components/ui/card";
import { requireClientSession } from "@/lib/portal-auth";
import { listPortalProjects } from "@/services/portal";

export const metadata: Metadata = { title: "Projects" };

export default async function PortalProjectsPage() {
  const actor = await requireClientSession();
  const projects = await listPortalProjects(actor);
  return (
    <div className="space-y-6">
      <PortalPageHeader title="Projects" description="Everything we're working on for you, and what's done." />
      <Card>
        <ProjectProgressList projects={projects} />
      </Card>
    </div>
  );
}
