import type { Metadata } from "next";
import { ProjectProgressList } from "@/components/portal/ProjectProgressList";
import { Card } from "@/components/ui/card";
import { requireClientSession } from "@/lib/portal-auth";
import { listPortalProjects } from "@/services/portal";

export const metadata: Metadata = { title: "Projects" };

export default async function PortalProjectsPage() {
  const actor = await requireClientSession();
  const projects = await listPortalProjects(actor);
  return (
    <>
      <h1 className="font-display text-[26px] font-semibold tracking-tight text-ink-950">Projects</h1>
      <p className="mt-1 text-sm text-ink-500">Everything we&rsquo;re working on for you, and what&rsquo;s done.</p>
      <Card className="mt-6">
        <ProjectProgressList projects={projects} />
      </Card>
    </>
  );
}
