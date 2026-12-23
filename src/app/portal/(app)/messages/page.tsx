import type { Metadata } from "next";
import { NewThreadButton } from "@/components/portal/NewThreadButton";
import { PortalPageHeader } from "@/components/portal/PortalPageHeader";
import { ThreadList } from "@/components/portal/ThreadList";
import { FilterTabs } from "@/components/portal/FilterTabs";
import { EmptyState } from "@/components/ui/EmptyState";
import { Card } from "@/components/ui/card";
import { requirePortalPermission } from "@/lib/portal-auth";
import { singleParams } from "@/lib/url";
import { listPortalProjects } from "@/services/portal";
import { listPortalThreads } from "@/services/portal-messages";
import type { FilterTab } from "@/types/portal";

export const metadata: Metadata = { title: "Messages" };

/** The filter value for older conversations that aren't about one project. */
const GENERAL = "general";

export default async function PortalMessagesPage({ searchParams }: PageProps<"/portal/messages">) {
  const actor = await requirePortalPermission("messages");
  const { project } = singleParams(await searchParams);
  const [threads, projects] = await Promise.all([listPortalThreads(actor), listPortalProjects(actor)]);

  const unreadIn = (projectId: string | null) => threads.filter((thread) => thread.projectId === projectId).reduce((sum, thread) => sum + thread.unread, 0);
  const shown = projects.filter((item) => item.status !== "completed" || threads.some((thread) => thread.projectId === item.id));
  const tabs: FilterTab[] = [
    { label: "All", href: "/portal/messages", active: !project, count: threads.reduce((sum, thread) => sum + thread.unread, 0) },
    ...shown.map((item) => ({ label: item.name, href: `/portal/messages?project=${item.id}`, active: project === item.id, count: unreadIn(item.id) })),
  ];
  if (threads.some((thread) => thread.projectId === null)) {
    tabs.push({ label: "General", href: `/portal/messages?project=${GENERAL}`, active: project === GENERAL, count: unreadIn(null) });
  }
  const projectOptions = projects.map((item) => ({ value: item.id, label: item.name }));

  const filtered = !project ? threads : threads.filter((thread) => thread.projectId === (project === GENERAL ? null : project));

  return (
    <div className="space-y-6">
      <PortalPageHeader
        title="Messages"
        description="Talk to the team about any of your projects. They usually reply within one working day."
        actions={<NewThreadButton projects={projectOptions} />}
      />
      {tabs.length > 2 ? <FilterTabs tabs={tabs} label="Conversations by project" countLabel=" unread" /> : null}
      <Card>
        {!threads.length ? (
          <EmptyState
            title="No messages yet"
            description="Say hello to your team 👋 Ask a question, share an idea or send a file, and the reply lands right here."
            action={projectOptions.length ? <NewThreadButton projects={projectOptions} label="Say hello" /> : undefined}
          />
        ) : project && !filtered.length ? (
          <EmptyState title="No conversations here yet" description="Start one with New message and pick this project." />
        ) : (
          <ThreadList threads={filtered} hideProject={Boolean(project) && project !== GENERAL} />
        )}
      </Card>
    </div>
  );
}
