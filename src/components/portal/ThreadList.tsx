import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn } from "@/lib/utils";
import type { ThreadListProps } from "@/types/portal";
import { LocalTime } from "@/components/ui/LocalTime";

/** The client's conversations, latest first, with the newest message and an unread count. */
export function ThreadList({ threads, hideProject = false }: ThreadListProps) {
  if (threads.length === 0) {
    return <EmptyState title="No messages yet" description="Start a conversation with the team and the replies will show here." />;
  }
  return (
    <ul className="divide-y divide-line">
      {threads.map((thread) => (
        <li key={thread.id}>
          <Link href={`/portal/messages/${thread.id}`} className="flex items-start gap-4 px-5 py-4 transition-colors duration-150 hover:bg-paper/60">
            <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", thread.unread ? "bg-accent-400 shadow-[0_0_8px_rgb(45_212_191/0.6)]" : "bg-transparent")} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <p className={cn("min-w-0 flex-1 truncate text-[14px]", thread.unread ? "font-semibold text-ink-950" : "font-medium text-ink-900")}>{thread.subject}</p>
                <time dateTime={thread.lastMessageAt} className="text-xs text-ink-500">
                  <LocalTime value={thread.lastMessageAt} format="relative" />
                </time>
              </div>
              {thread.preview ? <p className="mt-0.5 truncate text-[13px] text-ink-500">{thread.preview}</p> : null}
              <p className="mt-1 text-xs text-ink-400">
                {thread.projectName && !hideProject ? `${thread.projectName} · ` : ""}
                {thread.messageCount} {thread.messageCount === 1 ? "message" : "messages"}
              </p>
            </div>
            {thread.unread ? (
              <span className="rounded-full bg-accent-400 px-2 py-0.5 text-[11px] font-semibold text-on-accent tabular-nums">
                {thread.unread}
                <span className="sr-only"> unread</span>
              </span>
            ) : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}
