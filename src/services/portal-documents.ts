import "server-only";
import { query, queryOne } from "@/lib/db";
import { assertPortalCan } from "@/lib/portal-permissions";
import { privateBucket, signedDownloadUrl } from "@/lib/storage";
import { CLIENT_DOCUMENTS_TABLE, PROJECTS_TABLE, shownToClient, toClientDocument } from "@/models/portal";
import type { PortalActor } from "@/types/auth";
import type { ClientDocument, ClientDocumentRow } from "@/types/models/portal";

/*
 * Files the team shares with a client. Only rows with `client_visible` set, not on a hidden project, and only the
 * client's own: a document id from the URL is always paired with `actor.clientId`.
 */

/** Documents shared with the client, newest first. */
export async function listPortalDocuments(actor: PortalActor): Promise<ClientDocument[]> {
  assertPortalCan(actor, "documents");
  const rows = await query<ClientDocumentRow>(
    `select d.id, d.title, d.category, d.filename, d.mime_type, d.size_bytes::text as size_bytes, pr.name as project_name, d.created_at
     from ${CLIENT_DOCUMENTS_TABLE} d left join ${PROJECTS_TABLE} pr on pr.id = d.project_id and pr.client_visible
     where d.client_id = $1 and d.client_visible and ${shownToClient("d")} order by d.created_at desc`,
    [actor.clientId],
  );
  return rows.map(toClientDocument);
}

/** A short-lived download link for one shared document, or null when it isn't the client's or isn't shared. */
export async function getPortalDocumentUrl(actor: PortalActor, id: string): Promise<string | null> {
  assertPortalCan(actor, "documents");
  const row = await queryOne<{ path: string; filename: string }>(
    `select d.path, d.filename from ${CLIENT_DOCUMENTS_TABLE} d where d.id = $1 and d.client_id = $2 and d.client_visible and ${shownToClient("d")}`,
    [id, actor.clientId],
  );
  return row ? signedDownloadUrl(privateBucket(), row.path, row.filename, 120) : null;
}
