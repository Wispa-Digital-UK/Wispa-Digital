import "server-only";
import { randomUUID } from "node:crypto";
import { PROJECT_FILE_RULES } from "@/config/projects";
import { query, queryOne, transaction } from "@/lib/db";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertPortalCan } from "@/lib/portal-permissions";
import { createSignedUpload, privateBucket, removeObjects, signedDownloadUrl } from "@/lib/storage";
import { checkStoredUpload, safeFileName } from "@/lib/stored-upload";
import { CLIENT_DOCUMENTS_TABLE, PROJECTS_TABLE, sharedByClient, sharedFolder, shownToClient, toClientActivityActor, toClientDocument } from "@/models/portal";
import { USERS_TABLE } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import { notify } from "@/services/notifications";
import type { PortalActor } from "@/types/auth";
import type { ClientDocument, ClientDocumentRow } from "@/types/models/portal";
import type { SignedUpload } from "@/types/services";
import type { PortalShareInput } from "@/types/validations";

/*
 * Files between a client and the team. The team shares documents with `client_visible` set; the client shares files
 * back from their Documents page, into their own shared/ folder. Only the client's own rows are ever read: a document
 * id from the URL is always paired with `actor.clientId`.
 */

/** Documents shared with the client and files they shared with the team, newest first. */
export async function listPortalDocuments(actor: PortalActor): Promise<ClientDocument[]> {
  assertPortalCan(actor, "documents");
  const rows = await query<ClientDocumentRow>(
    `select d.id, d.title, d.category, d.filename, d.mime_type, d.size_bytes::text as size_bytes, pr.id as project_id, pr.name as project_name, d.created_at,
       ${sharedByClient("d")} as from_client, case when ${sharedByClient("d")} then u.name end as shared_by_name, coalesce(d.uploaded_by = $2, false) as mine
     from ${CLIENT_DOCUMENTS_TABLE} d left join ${PROJECTS_TABLE} pr on pr.id = d.project_id and pr.client_visible
     left join ${USERS_TABLE} u on u.id = d.uploaded_by
     where d.client_id = $1 and d.client_visible and ${shownToClient("d")} order by d.created_at desc`,
    [actor.clientId, actor.userId],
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

/** A one-time upload URL in the client's shared/ folder, for a file they are about to share. */
export async function createPortalShareUpload(actor: PortalActor, filename: string): Promise<SignedUpload> {
  assertPortalCan(actor, "documents");
  return createSignedUpload(privateBucket(), `${sharedFolder(actor.clientId)}${randomUUID()}/${safeFileName(filename, "file")}`);
}

/**
 * Shares an uploaded file with the team on one of the client's projects. Storage's word on its type and size is
 * checked first; the team is told, and finds it on the project's Files tab.
 */
export async function sharePortalDocument(actor: PortalActor, input: PortalShareInput): Promise<void> {
  assertPortalCan(actor, "documents");
  const file = input.file!;
  const stored = await checkStoredUpload(file.path, sharedFolder(actor.clientId), PROJECT_FILE_RULES);
  const title = (input.title ?? (file.filename.replace(/\.[^.]+$/, "") || file.filename)).slice(0, 160);
  await transaction(async (client) => {
    const project = await queryOne<{ name: string }>(
      `select name from ${PROJECTS_TABLE} where id = $1 and client_id = $2 and client_visible`,
      [input.projectId, actor.clientId],
      client,
    );
    if (!project) throw new ConflictError("Pick one of your projects.", "projectId");
    const row = await queryOne<{ id: string }>(
      `insert into ${CLIENT_DOCUMENTS_TABLE} (client_id, project_id, title, category, path, filename, mime_type, size_bytes, client_visible, uploaded_by)
       values ($1, $2, $3, 'other', $4, $5, $6, $7, true, $8) returning id`,
      [actor.clientId, input.projectId, title, file.path, file.filename, stored.mimeType, Math.max(stored.size, 1), actor.userId],
      client,
    );
    if (!row) throw new Error("Insert returned no row");
    await logActivity(client, toClientActivityActor(actor), {
      action: "upload",
      entityType: "document",
      entityId: row.id,
      projectId: input.projectId,
      summary: `${actor.name} (${actor.clientName}) shared “${title}”`,
    });
    await notify(
      client,
      { permission: "projects:view" },
      { type: "system", title: `${actor.name} (${actor.clientName}) shared a file`, message: `${title} · ${project.name}`, link: `/admin/projects/${input.projectId}?tab=files` },
    );
  });
}

/** Takes back a file the signed-in person shared. Someone else's, or one the team shared, is left alone. */
export async function removePortalDocument(actor: PortalActor, id: string): Promise<void> {
  assertPortalCan(actor, "documents");
  const path = await transaction(async (client) => {
    const row = await queryOne<{ title: string; project_id: string | null; path: string }>(
      `delete from ${CLIENT_DOCUMENTS_TABLE} d where d.id = $1 and d.client_id = $2 and d.uploaded_by = $3 and ${sharedByClient("d")}
       returning d.title, d.project_id, d.path`,
      [id, actor.clientId, actor.userId],
      client,
    );
    if (!row) throw new NotFoundError("That file has already been removed.");
    await logActivity(client, toClientActivityActor(actor), {
      action: "delete",
      entityType: "document",
      entityId: id,
      projectId: row.project_id,
      summary: `${actor.name} (${actor.clientName}) removed “${row.title}”`,
    });
    return row.path;
  });
  await removeObjects(privateBucket(), [path]).catch((error: unknown) => console.error("[portal] could not remove a shared file", error));
}
