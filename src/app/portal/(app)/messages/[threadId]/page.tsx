import { ArrowLeft, Clock, FolderKanban, MessagesSquare } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChatAvatar } from "@/components/portal/ChatAvatar";
import { MessageComposer } from "@/components/portal/MessageComposer";
import { MessageThread } from "@/components/portal/MessageThread";
import { ThreadReadBeacon } from "@/components/portal/ThreadReadBeacon";
import { Card } from "@/components/ui/card";
import { requirePortalPermission } from "@/lib/portal-auth";
import { idSchema } from "@/lib/validations/common";
import { getPortalThread } from "@/services/portal-messages";
import { markThreadReadAction, sendMessageAction } from "../actions";

export const metadata: Metadata = { title: "Conversation" };

/**
 * One conversation: a dark header with its subject, project and the people in it, the messages as a chat, and a reply
 * box. Anyone else's conversation, or a bad id, is a 404.
 */
export default async function PortalThreadPage({ params }: PageProps<"/portal/messages/[threadId]">) {
  const [actor, { threadId }] = await Promise.all([requirePortalPermission("messages"), params]);
  const parsed = idSchema.safeParse(threadId);
  if (!parsed.success) notFound();
  const thread = await getPortalThread(actor, parsed.data);
  if (!thread) notFound();

  const people = [...new Map(thread.messages.filter((message) => !message.mine).map((message) => [`${message.authorType}:${message.authorName}`, message])).values()];

  return (
    <div className="space-y-4">
      <ThreadReadBeacon threadId={thread.id} action={markThreadReadAction} />
      <Link href="/portal/messages" className="inline-flex min-h-10 items-center gap-1.5 text-[13px] font-medium text-ink-500 hover:text-ink-950">
        <ArrowLeft className="size-4" aria-hidden="true" /> Messages
      </Link>
      <Card className="overflow-hidden">
        <div className="bg-hero relative isolate overflow-hidden px-5 py-6 sm:px-6">
          <span className="bg-grid pointer-events-none absolute inset-0 -z-10 opacity-60" aria-hidden="true" />
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap gap-2 text-xs">
                {thread.projectName ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] px-2.5 py-1 font-medium text-teal-200 ring-1 ring-white/10 ring-inset">
                    <FolderKanban className="size-3.5" aria-hidden="true" /> {thread.projectName}
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] px-2.5 py-1 text-slate-300 ring-1 ring-white/10 ring-inset">
                  <MessagesSquare className="size-3.5" aria-hidden="true" /> {thread.messages.length} {thread.messages.length === 1 ? "message" : "messages"}
                </span>
              </div>
              <h1 className="mt-3 font-display text-xl leading-snug font-semibold tracking-tight text-white sm:text-2xl">{thread.subject}</h1>
            </div>
            {people.length ? (
              <div className="flex items-center gap-3">
                <div className="flex -space-x-2">
                  {people.slice(0, 4).map((person) => (
                    <ChatAvatar key={`${person.authorType}:${person.authorName}`} name={person.authorName} photo={person.photo} staff={person.authorType === "staff"} className="size-9 text-xs ring-[#061118]" />
                  ))}
                </div>
                <p className="max-w-48 text-xs leading-5 text-slate-300">With {people.map((person) => person.authorName.split(/\s+/)[0]).join(", ")}</p>
              </div>
            ) : null}
          </div>
        </div>
        <MessageThread threadId={thread.id} messages={thread.messages} />
        <div className="border-t border-line bg-paper/50 p-5 sm:px-6">
          <MessageComposer action={sendMessageAction.bind(null, thread.id)} submitLabel="Send reply" resetOnSuccess />
          <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-500">
            <Clock className="size-3.5 shrink-0" aria-hidden="true" /> The team usually replies within one working day. We email you when they do, unless you turn that off on
            your profile.
          </p>
        </div>
      </Card>
    </div>
  );
}
