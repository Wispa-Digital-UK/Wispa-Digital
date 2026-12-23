import { redirectToPortalFile } from "@/lib/portal-download";
import { getPortalDeliverableFileUrl, getPortalRequestFileUrl } from "@/services/portal";

/**
 * A deliverable's file, for the client it belongs to. `?file=yours` is the file they attached when asking for changes;
 * `?request=<id>` the one on a later request for more changes.
 */
export async function GET(request: Request, { params }: RouteContext<"/portal/deliverables/[id]/download">) {
  const { id } = await params;
  const query = new URL(request.url).searchParams;
  const requestId = query.get("request");
  if (requestId !== null) return redirectToPortalFile([id, requestId], (actor) => getPortalRequestFileUrl(actor, id, requestId));
  const which = query.get("file") === "yours" ? "yours" : "deliverable";
  return redirectToPortalFile([id], (actor) => getPortalDeliverableFileUrl(actor, id, which));
}
