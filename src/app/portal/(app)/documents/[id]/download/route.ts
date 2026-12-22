import { redirectToPortalFile } from "@/lib/portal-download";
import { getPortalDocumentUrl } from "@/services/portal-documents";

/** A document shared with the client. */
export async function GET(_request: Request, { params }: RouteContext<"/portal/documents/[id]/download">) {
  const { id } = await params;
  return redirectToPortalFile([id], (actor) => getPortalDocumentUrl(actor, id));
}
