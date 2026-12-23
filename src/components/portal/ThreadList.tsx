import { ChevronRight, FolderKanban, MessagesSquare, Sparkles } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";
import { LocalTime } from "@/components/ui/LocalTime";
import { cn } from "@/lib/utils";
import type { ThreadListProps } from "@/types/portal";
import { ChatAvatar } from "./ChatAvatar";

/**
 * The client's conversations as cards, latest first: who wrote last and what they said, the project, how many
 * messages, and when. Unread ones glow teal with a count; a fresh reply from the team says so.
 */
export function ThreadList({ threads, hideProject = false }: ThreadListProps) {
  if (threads.length === 0) {
    return <EmptyState title="No messages yet" description="Start a conversation with the team and the replies will show here." />;
  }
  return (
    <ul className="space-y-3">
      {threads.map((thread) => {
        const unread = thread.unread > 0;
        const { lastAuthor } = thread;
        const who = lastAuthor.mine ? "You" : lastAuthor.name.split(/\s+/)[0] || lastAuthor.name;
        return (
          <li key={thread.id}>
            <Link
              href={`/portal/messages/${thread.id}`}
              className={cn(
                "group relative flex items-center gap-4 overflow-hidden rounded-2xl border p-4 transition duration-200 hover:-translate-y-px sm:px-5",
                "motion-reduce:transition-none motion-reduce:hover:translate-y-0",
                unread
                  ? "border-accent-400/40 bg-linear-to-r from-accent-400/[0.09] via-card to-card shadow-soft hover:border-accent-400/60"
                  : "border-line bg-card hover:border-ink-300 hover:shadow-soft",
              )}
            >
              {unread ? <span className="absolute inset-y-4 left-0 w-1 rounded-r-full bg-accent-400 shadow-glow" aria-hidden="true" /> : null}
              <ChatAvatar name={lastAuthor.name} photo={lastAuthor.photo} staff={lastAuthor.staff} className="size-11 text-sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-3">
                  <p className={cn("min-w-0 flex-1 truncate text-[15px]", unread ? "font-semibold text-ink-950" : "font-medium text-ink-900")}>{thread.subject}</p>
                  <span className={cn("shrink-0 text-xs", unread ? "font-medium text-accent-700" : "text-ink-500")}>
                    <LocalTime value={thread.lastMessageAt} format="relative" />
                  </span>
                </div>
                {thread.preview ? (
                  <p className={cn("mt-0.5 truncate text-[13px]", unread ? "text-ink-700" : "text-ink-500")}>
                    <span className="font-medium text-ink-800">{who}:</span> {thread.preview}
                  </p>
                ) : null}
                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
                  {unread && lastAuthor.staff ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-accent-400/15 px-2 py-0.5 font-semibold text-accent-700 ring-1 ring-accent-400/25 ring-inset">
                      <Sparkles className="size-3" aria-hidden="true" /> New reply from the team
                    </span>
                  ) : null}
                  {thread.projectName && !hideProject ? (
                    <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-ink-100 px-2 py-0.5 font-medium text-ink-700">
                      <FolderKanban className="size-3 shrink-0" aria-hidden="true" /> <span className="truncate">{thread.projectName}</span>
                    </span>
                  ) : null}
                  <span className="inline-flex items-center gap-1 rounded-full bg-ink-100 px-2 py-0.5 text-ink-600">
                    <MessagesSquare className="size-3" aria-hidden="true" /> {thread.messageCount} {thread.messageCount === 1 ? "message" : "messages"}
                  </span>
                </div>
              </div>
              {unread ? (
                <span className="grid h-6 min-w-6 shrink-0 place-items-center rounded-full bg-accent-400 px-1.5 text-xs font-semibold text-on-accent tabular-nums shadow-glow">
                  {thread.unread}
                  <span className="sr-only"> unread</span>
                </span>
              ) : (
                <ChevronRight className="size-5 shrink-0 text-ink-400 transition-transform group-hover:translate-x-0.5 group-hover:text-ink-700" aria-hidden="true" />
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
