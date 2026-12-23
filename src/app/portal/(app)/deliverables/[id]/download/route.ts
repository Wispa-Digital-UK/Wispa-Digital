import { redirectToPortalFile } from "@/lib/portal-download";
import { getPortalDeliverableFileUrl } from "@/services/portal";

/** A deliverable's file, for the client it belongs to; `?file=yours` is the file they attached when asking for changes. */
export async function GET(request: Request, { params }: RouteContext<"/portal/deliverables/[id]/download">) {
  const { id } = await params;
  const which = new URL(request.url).searchParams.get("file") === "yours" ? "yours" : "deliverable";
  return redirectToPortalFile([id], (actor) => getPortalDeliverableFileUrl(actor, id, which));
}
