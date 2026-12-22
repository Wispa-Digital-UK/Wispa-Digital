import { redirectToPortalFile } from "@/lib/portal-download";
import { getPortalDeliverableFileUrl } from "@/services/portal";

/** A deliverable's file, for the client it belongs to. */
export async function GET(_request: Request, { params }: RouteContext<"/portal/deliverables/[id]/download">) {
  const { id } = await params;
  return redirectToPortalFile([id], (actor) => getPortalDeliverableFileUrl(actor, id));
}
