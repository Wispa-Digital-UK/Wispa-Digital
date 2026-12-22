import { redirectToPortalFile } from "@/lib/portal-download";
import { getPortalAttachmentUrl } from "@/services/portal-messages";

/** A file on a message in one of the client's conversations. */
export async function GET(_request: Request, { params }: RouteContext<"/portal/messages/[threadId]/attachments/[attachmentId]">) {
  const { threadId, attachmentId } = await params;
  return redirectToPortalFile([threadId, attachmentId], (actor) => getPortalAttachmentUrl(actor, threadId, attachmentId));
}
