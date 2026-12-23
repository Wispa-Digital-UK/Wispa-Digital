import { FolderKanban, Lock } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { staffThreadHref } from "@/lib/projects";
import { cn } from "@/lib/utils";
import type { StaffThreadListProps } from "@/types/admin";
import { LocalTime } from "@/components/ui/LocalTime";

/**
 * Client conversations, latest first: which client, which project, the subject and the newest message. One opens
 * in its project's Inbox; an older one without a project opens on its own page, to be filed under one.
 */
export function StaffThreadList({ threads, hideClient = false, hideProject = false, empty }: StaffThreadListProps) {
  if (threads.length === 0) {
    return <EmptyState title="No messages" description={empty ?? "When a client writes from their portal, the conversation shows here."} />;
  }
  return (
    <ul className="divide-y divide-line">
      {threads.map((thread) => (
        <li key={thread.id}>
          <Link href={staffThreadHref(thread.id, thread.projectId)} scroll={false} className="flex items-start gap-3 px-5 py-4 transition-colors duration-150 hover:bg-paper/60">
            <span className={cn("mt-2 size-2 shrink-0 rounded-full", thread.unread ? "bg-accent-500" : "bg-transparent")} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {hideClient ? null : <span className="text-[13px] font-semibold text-accent-700">{thread.clientName}</span>}
                {hideProject ? null : thread.projectName ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-ink-50 px-2 py-0.5 text-[11px] font-medium text-ink-600 ring-1 ring-line ring-inset">
                    <FolderKanban className="size-3" aria-hidden="true" />
                    {thread.projectName}
                  </span>
                ) : (
                  <Badge tone="warning">No project</Badge>
                )}
                <time dateTime={thread.lastMessageAt} className="ml-auto text-xs text-ink-500">
                  <LocalTime value={thread.lastMessageAt} format="relative" />
                </time>
              </div>
              <p className={cn("mt-1 truncate text-[14px]", thread.unread ? "font-semibold text-ink-950" : "font-medium text-ink-900")}>{thread.subject}</p>
              {thread.preview ? (
                <p className="mt-0.5 flex items-center gap-1.5 truncate text-[13px] text-ink-500">
                  {thread.lastInternal ? <Lock className="size-3 shrink-0 text-warning-600" aria-label="Internal note" /> : null}
                  <span className="truncate">{thread.preview}</span>
                </p>
              ) : null}
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1.5">
              {thread.unread ? (
                <span className="rounded-full bg-accent-500 px-2 py-0.5 text-[11px] font-semibold text-white tabular-nums">
                  {thread.unread}
                  <span className="sr-only"> unread</span>
                </span>
              ) : null}
              {thread.awaitingReply ? <Badge tone="warning">Needs reply</Badge> : null}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
