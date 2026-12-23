import type { Metadata } from "next";
import { PortalPageHeader } from "@/components/portal/PortalPageHeader";
import { ProjectCards } from "@/components/portal/ProjectCards";
import { requireClientSession } from "@/lib/portal-auth";
import { listPortalProjects } from "@/services/portal";

export const metadata: Metadata = { title: "Projects" };

export default async function PortalProjectsPage() {
  const actor = await requireClientSession();
  const projects = await listPortalProjects(actor);
  return (
    <div className="space-y-6">
      <PortalPageHeader title="Projects" description="Everything we're working on for you: how far along it is, what's next and anything waiting for you." />
      <ProjectCards projects={projects} />
    </div>
  );
}
