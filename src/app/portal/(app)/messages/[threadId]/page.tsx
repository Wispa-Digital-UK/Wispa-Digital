import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MessageComposer } from "@/components/portal/MessageComposer";
import { MessageThread } from "@/components/portal/MessageThread";
import { PortalPageHeader } from "@/components/portal/PortalPageHeader";
import { ThreadReadBeacon } from "@/components/portal/ThreadReadBeacon";
import { Card, CardBody } from "@/components/ui/card";
import { requirePortalPermission } from "@/lib/portal-auth";
import { idSchema } from "@/lib/validations/common";
import { getPortalThread } from "@/services/portal-messages";
import { markThreadReadAction, sendMessageAction } from "../actions";

export const metadata: Metadata = { title: "Conversation" };

/** One conversation and a reply box. Anyone else's conversation, or a bad id, is a 404. */
export default async function PortalThreadPage({ params }: PageProps<"/portal/messages/[threadId]">) {
  const [actor, { threadId }] = await Promise.all([requirePortalPermission("messages"), params]);
  const parsed = idSchema.safeParse(threadId);
  if (!parsed.success) notFound();
  const thread = await getPortalThread(actor, parsed.data);
  if (!thread) notFound();

  return (
    <div className="space-y-6">
      <ThreadReadBeacon threadId={thread.id} action={markThreadReadAction} />
      <PortalPageHeader title={thread.subject} description={thread.projectName ?? undefined} back={{ href: "/portal/messages", label: "Messages" }} />
      <Card>
        <MessageThread threadId={thread.id} messages={thread.messages} />
        <CardBody className="border-t border-line">
          <MessageComposer action={sendMessageAction.bind(null, thread.id)} submitLabel="Send reply" resetOnSuccess />
          <p className="mt-3 text-xs text-ink-500">The team usually replies within one working day, and you&rsquo;ll get an email when they do.</p>
        </CardBody>
      </Card>
    </div>
  );
}
