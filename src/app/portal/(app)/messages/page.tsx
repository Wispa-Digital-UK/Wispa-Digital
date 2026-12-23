import { Clock, Inbox, MessagesSquare, Paperclip } from "lucide-react";
import type { Metadata } from "next";
import { FilterTabs } from "@/components/portal/FilterTabs";
import { NewThreadButton } from "@/components/portal/NewThreadButton";
import { PortalHero } from "@/components/portal/PortalHero";
import { ThreadList } from "@/components/portal/ThreadList";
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

const chip = "inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-3 py-1.5 text-[13px] text-slate-200 ring-1 ring-white/10 ring-inset";

export default async function PortalMessagesPage({ searchParams }: PageProps<"/portal/messages">) {
  const actor = await requirePortalPermission("messages");
  const { project } = singleParams(await searchParams);
  const [threads, projects] = await Promise.all([listPortalThreads(actor), listPortalProjects(actor)]);

  const unread = threads.reduce((sum, thread) => sum + thread.unread, 0);
  const unreadIn = (projectId: string | null) => threads.filter((thread) => thread.projectId === projectId).reduce((sum, thread) => sum + thread.unread, 0);
  const shown = projects.filter((item) => item.status !== "completed" || threads.some((thread) => thread.projectId === item.id));
  const tabs: FilterTab[] = [
    { label: "All", href: "/portal/messages", active: !project, count: unread },
    ...shown.map((item) => ({ label: item.name, href: `/portal/messages?project=${item.id}`, active: project === item.id, count: unreadIn(item.id) })),
  ];
  if (threads.some((thread) => thread.projectId === null)) {
    tabs.push({ label: "General", href: `/portal/messages?project=${GENERAL}`, active: project === GENERAL, count: unreadIn(null) });
  }
  const projectOptions = projects.map((item) => ({ value: item.id, label: item.name }));

  const filtered = !project ? threads : threads.filter((thread) => thread.projectId === (project === GENERAL ? null : project));

  return (
    <div className="space-y-6">
      <PortalHero
        icon={MessagesSquare}
        eyebrow="Messages"
        title={unread ? `You have ${unread === 1 ? "a new reply" : `${unread} new replies`}` : "Talk to your Wispa team"}
        description="Ask a question, share an idea or send a file about any of your projects. Every reply lands here, and we email you too."
        actions={<NewThreadButton projects={projectOptions} />}
      >
        <ul className="flex flex-wrap gap-2">
          <li className={chip}>
            <Inbox className="size-4 text-teal-300" aria-hidden="true" />
            {threads.length} {threads.length === 1 ? "conversation" : "conversations"}
            {unread ? <span className="rounded-full bg-teal-300 px-1.5 text-[11px] font-semibold text-on-accent tabular-nums">{unread} unread</span> : null}
          </li>
          <li className={chip}>
            <Clock className="size-4 text-teal-300" aria-hidden="true" /> Replies within one working day
          </li>
          <li className={chip}>
            <Paperclip className="size-4 text-teal-300" aria-hidden="true" /> Files and screenshots welcome
          </li>
        </ul>
      </PortalHero>

      {tabs.length > 2 ? <FilterTabs tabs={tabs} label="Conversations by project" countLabel=" unread" /> : null}

      {!threads.length ? (
        <Card>
          <EmptyState
            title="No messages yet"
            description="Say hello to your team 👋 Ask a question, share an idea or send a file, and the reply lands right here."
            action={projectOptions.length ? <NewThreadButton projects={projectOptions} label="Say hello" /> : undefined}
          />
        </Card>
      ) : project && !filtered.length ? (
        <Card>
          <EmptyState title="No conversations here yet" description="Start one with New message and pick this project." />
        </Card>
      ) : (
        <ThreadList threads={filtered} hideProject={Boolean(project) && project !== GENERAL} />
      )}
    </div>
  );
}
