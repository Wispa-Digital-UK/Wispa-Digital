import { can } from "@/lib/permissions";
import { getAdminSession } from "@/lib/session";
import { idSchema } from "@/lib/validations/common";
import { getStaffAttachmentUrl } from "@/services/client-messages";

/** Downloads a file a client attached: a fresh signed link each time, so links on the page never expire. */
export async function GET(_request: Request, { params }: RouteContext<"/admin/messages/[id]/attachments/[attachmentId]">) {
  const actor = await getAdminSession();
  if (!actor) return new Response("Sign in to download this file.", { status: 401 });
  if (!can(actor, "messages:view")) return new Response("You don’t have access to this file.", { status: 403 });
  const { id, attachmentId } = await params;
  if (!idSchema.safeParse(id).success || !idSchema.safeParse(attachmentId).success) return new Response("Not found", { status: 404 });
  const url = await getStaffAttachmentUrl(actor, id, attachmentId).catch((error: unknown) => {
    console.error("[messages] download failed", error);
    return null;
  });
  return url ? Response.redirect(url, 302) : new Response("Not found", { status: 404 });
}
