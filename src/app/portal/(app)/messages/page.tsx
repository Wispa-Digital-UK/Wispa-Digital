import type { Metadata } from "next";
import { NewThreadButton } from "@/components/portal/NewThreadButton";
import { PortalPageHeader } from "@/components/portal/PortalPageHeader";
import { ThreadList } from "@/components/portal/ThreadList";
import { ThreadProjectTabs } from "@/components/portal/ThreadProjectTabs";
import { EmptyState } from "@/components/ui/EmptyState";
import { Card } from "@/components/ui/card";
import { requirePortalPermission } from "@/lib/portal-auth";
import { singleParams } from "@/lib/url";
import { listPortalProjects } from "@/services/portal";
import { listPortalThreads } from "@/services/portal-messages";
import type { ThreadFilterTab } from "@/types/portal";

export const metadata: Metadata = { title: "Messages" };

/** The filter value for older conversations that aren't about one project. */
const GENERAL = "general";

export default async function PortalMessagesPage({ searchParams }: PageProps<"/portal/messages">) {
  const actor = await requirePortalPermission("messages");
  const { project } = singleParams(await searchParams);
  const [threads, projects] = await Promise.all([listPortalThreads(actor), listPortalProjects(actor)]);

  const unreadIn = (projectId: string | null) => threads.filter((thread) => thread.projectId === projectId).reduce((sum, thread) => sum + thread.unread, 0);
  const shown = projects.filter((item) => item.status !== "completed" || threads.some((thread) => thread.projectId === item.id));
  const tabs: ThreadFilterTab[] = [
    { label: "All", href: "/portal/messages", active: !project, unread: threads.reduce((sum, thread) => sum + thread.unread, 0) },
    ...shown.map((item) => ({ label: item.name, href: `/portal/messages?project=${item.id}`, active: project === item.id, unread: unreadIn(item.id) })),
  ];
  if (threads.some((thread) => thread.projectId === null)) {
    tabs.push({ label: "General", href: `/portal/messages?project=${GENERAL}`, active: project === GENERAL, unread: unreadIn(null) });
  }

  const filtered = !project ? threads : threads.filter((thread) => thread.projectId === (project === GENERAL ? null : project));

  return (
    <div className="space-y-6">
      <PortalPageHeader
        title="Messages"
        description="Talk to the team on each of your projects. Attach files of up to 10 MB."
        actions={<NewThreadButton projects={projects.map((item) => ({ value: item.id, label: item.name }))} />}
      />
      {tabs.length > 2 ? <ThreadProjectTabs tabs={tabs} /> : null}
      <Card>
        {project && !filtered.length ? (
          <EmptyState title="No conversations here yet" description="Start one with New message and pick this project." />
        ) : (
          <ThreadList threads={filtered} hideProject={Boolean(project) && project !== GENERAL} />
        )}
      </Card>
    </div>
  );
}
