import { can } from "@/lib/permissions";
import { getAdminSession } from "@/lib/session";
import { idSchema } from "@/lib/validations/common";
import { getStaffDeliverableUrl, getStaffRequestFileUrl } from "@/services/project-files";

/**
 * Downloads a deliverable's file (`?file=client`: the one the client attached when asking for changes; `?request=<id>`:
 * the one on a later request for more changes): a fresh signed link each time, so links on the page never expire.
 */
export async function GET(request: Request, { params }: RouteContext<"/admin/deliverables/[id]/download">) {
  const actor = await getAdminSession();
  if (!actor) return new Response("Sign in to download this file.", { status: 401 });
  if (!can(actor, "deliverables:view")) return new Response("You don’t have access to this file.", { status: 403 });
  const { id } = await params;
  if (!idSchema.safeParse(id).success) return new Response("Not found", { status: 404 });
  const query = new URL(request.url).searchParams;
  const requestId = query.get("request");
  if (requestId !== null && !idSchema.safeParse(requestId).success) return new Response("Not found", { status: 404 });
  const which = query.get("file") === "client" ? "client" : "deliverable";
  const url = await (requestId ? getStaffRequestFileUrl(actor, id, requestId) : getStaffDeliverableUrl(actor, id, which)).catch((error: unknown) => {
    console.error("[deliverables] download failed", error);
    return null;
  });
  return url ? Response.redirect(url, 302) : new Response("Not found", { status: 404 });
}
