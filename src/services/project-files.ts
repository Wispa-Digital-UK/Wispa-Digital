import "server-only";
import { randomUUID } from "node:crypto";
import { ADMIN_PAGE_SIZE } from "@/config/admin-nav";
import { PROJECT_FILE_RULES, staffDeliverableLabels } from "@/config/projects";
import { query, queryOne, transaction } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { createSignedUpload, privateBucket, removeObjects, signedDownloadUrl } from "@/lib/storage";
import { checkStoredUpload, safeFileName } from "@/lib/stored-upload";
import { CLIENTS_TABLE } from "@/models/crm";
import { CLIENT_DOCUMENTS_TABLE, DELIVERABLE_REQUESTS_JSON, DELIVERABLE_REQUESTS_TABLE, DELIVERABLES_TABLE, PROJECTS_TABLE, sharedByClient } from "@/models/portal";
import { toStaffDeliverable, toStaffDocument } from "@/models/projects";
import { USERS_TABLE } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import { sendDeliverableEmail } from "@/services/emails";
import { notifyClient } from "@/services/notifications";
import type { AdminActor, Permission } from "@/types/auth";
import type { Paginated } from "@/types/content";
import type { CountRow, Queryable } from "@/types/db";
import type { DeliverableStatus } from "@/types/models/portal";
import type { StaffDeliverable, StaffDeliverableRow, StaffDocument, StaffDocumentRow } from "@/types/models/projects";
import type { ProjectFileKind, SignedUpload, StoredObjectInfo } from "@/types/services";
import type { DeliverableInput, DocumentInput } from "@/types/validations";

/*
 * A project's files from the team's side: deliverables (what the client signs off) and shared documents.
 * Files go straight from the browser to the client's folder of the private bucket through one-time URLs, and are
 * only ever downloaded through short-lived signed links. client_visible decides what the portal shows.
 */

const selectDeliverable = `
  select d.*, d.due_date::text as due_date, p.name as project_name, c.name as client_name, ${DELIVERABLE_REQUESTS_JSON} as requests
  from ${DELIVERABLES_TABLE} d
  join ${PROJECTS_TABLE} p on p.id = d.project_id
  join ${CLIENTS_TABLE} c on c.id = p.client_id`;

/** Who may upload each kind of file. */
const uploadPermission: Record<ProjectFileKind, Permission> = { deliverables: "deliverables:edit", documents: "projects:edit" };

async function projectClient(client: Queryable | undefined, projectId: string): Promise<{ clientId: string; name: string }> {
  const row = await queryOne<{ client_id: string; name: string }>(`select client_id, name from ${PROJECTS_TABLE} where id = $1`, [projectId], client);
  if (!row) throw new NotFoundError("That project no longer exists.");
  return { clientId: row.client_id, name: row.name };
}

/** A one-time upload URL in the project's client folder, under deliverables/ or documents/. */
export async function createProjectUpload(actor: AdminActor, projectId: string, kind: ProjectFileKind, filename: string): Promise<SignedUpload> {
  assertCan(actor, uploadPermission[kind]);
  const { clientId } = await projectClient(undefined, projectId);
  return createSignedUpload(privateBucket(), `portal/${clientId}/${kind}/${randomUUID()}/${safeFileName(filename, "file")}`);
}

/** Checks an uploaded file landed in this client's folder for its kind, and is a type and size we take. */
const checkUpload = (clientId: string, kind: ProjectFileKind, path: string): Promise<StoredObjectInfo> =>
  checkStoredUpload(path, `portal/${clientId}/${kind}/`, PROJECT_FILE_RULES);

// --- Deliverables -------------------------------------------------------------

/** A project's deliverables: what waits on the team first, then on the client, then the rest. */
export async function listProjectDeliverables(actor: AdminActor, projectId: string): Promise<StaffDeliverable[]> {
  assertCan(actor, "deliverables:view");
  const rows = await query<StaffDeliverableRow>(
    `${selectDeliverable} where d.project_id = $1
     order by case d.status when 'changes_requested' then 0 when 'in_progress' then 1 when 'awaiting_approval' then 2 else 3 end, d.due_date nulls last, d.created_at desc`,
    [projectId],
  );
  return rows.map(toStaffDeliverable);
}

/** Deliverables across every project, for the Deliverables tab. */
export async function listDeliverables(actor: AdminActor, status: DeliverableStatus | undefined, page: number, pageSize = ADMIN_PAGE_SIZE): Promise<Paginated<StaffDeliverable>> {
  assertCan(actor, "deliverables:view");
  const params: unknown[] = status ? [status] : [];
  const where = status ? "where d.status = $1" : "";
  const [rows, count] = await Promise.all([
    query<StaffDeliverableRow>(
      `${selectDeliverable} ${where}
       order by case d.status when 'changes_requested' then 0 when 'in_progress' then 1 when 'awaiting_approval' then 2 else 3 end, d.due_date nulls last, d.updated_at desc
       limit ${pageSize} offset ${(page - 1) * pageSize}`,
      params,
    ),
    queryOne<CountRow>(`select count(*)::int as total from ${DELIVERABLES_TABLE} d ${where}`, params),
  ]);
  return { items: rows.map(toStaffDeliverable), total: count?.total ?? 0, page, pageSize };
}

/** Counts per status, for the Deliverables tab's filters. */
export async function countDeliverables(actor: AdminActor): Promise<Record<DeliverableStatus | "all", number>> {
  assertCan(actor, "deliverables:view");
  const rows = await query<{ status: DeliverableStatus; total: number }>(`select status, count(*)::int as total from ${DELIVERABLES_TABLE} group by status`);
  const counts = { all: 0, in_progress: 0, awaiting_approval: 0, changes_requested: 0, approved: 0 };
  for (const row of rows) {
    counts[row.status] = row.total;
    counts.all += row.total;
  }
  return counts;
}

/** Tells the client a deliverable is ready for their review, when they can see it. True when it did, so the email can follow the commit. */
async function askClient(client: Queryable, clientId: string, projectId: string, title: string, visible: boolean, status: DeliverableStatus): Promise<boolean> {
  if (!visible || status !== "awaiting_approval") return false;
  // A hidden project's work stays with the team: the client is told once the project is shown to them.
  const project = await queryOne<{ client_visible: boolean }>(`select client_visible from ${PROJECTS_TABLE} where id = $1`, [projectId], client);
  if (!project?.client_visible) return false;
  await notifyClient(client, clientId, { type: "deliverable", title: `Ready for your review: ${title}`, message: "Approve it or ask for changes.", link: `/portal/deliverables` });
  return true;
}

export async function createDeliverable(actor: AdminActor, projectId: string, input: DeliverableInput): Promise<void> {
  assertCan(actor, "deliverables:create");
  if (input.clientVisible) assertCan(actor, "deliverables:publish");
  const asked = await transaction(async (client) => {
    const project = await projectClient(client, projectId);
    const file = input.file ? await checkUpload(project.clientId, "deliverables", input.file.path) : null;
    const row = await queryOne<{ id: string }>(
      `insert into ${DELIVERABLES_TABLE}
         (project_id, title, description, status, due_date, internal_notes, client_visible, file_path, file_name, file_size,
          submitted_at, approved_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
          case when $4 = 'awaiting_approval' then now() end, case when $4 = 'approved' then now() end)
       returning id`,
      [
        projectId,
        input.title,
        input.description,
        input.status,
        input.dueDate,
        input.internalNotes,
        input.clientVisible,
        input.file?.path ?? null,
        input.file?.filename ?? null,
        file ? Math.max(file.size, 1) : null,
      ],
      client,
    );
    if (!row) throw new Error("Insert returned no row");
    await logActivity(client, actor, { action: "create", entityType: "deliverable", entityId: row.id, projectId, summary: `Added deliverable “${input.title}”` });
    return askClient(client, project.clientId, projectId, input.title, input.clientVisible, input.status);
  });
  if (asked) await sendDeliverableEmail(actor, projectId, input.title);
}

/**
 * Saves a deliverable. A new file replaces the last and bumps the version. Sending it for review again, or marking it
 * approved, closes the client's round of changes: their last answer, their requests for more changes and the files
 * attached to them go. Old files are removed once the change is saved.
 */
export async function updateDeliverable(actor: AdminActor, id: string, input: DeliverableInput): Promise<void> {
  assertCan(actor, "deliverables:edit");
  const saved = await transaction(async (client) => {
    const before = await queryOne<{ project_id: string; client_id: string; status: DeliverableStatus; client_visible: boolean; file_path: string | null; client_file_path: string | null }>(
      `select d.project_id, p.client_id, d.status, d.client_visible, d.file_path, d.client_file_path
       from ${DELIVERABLES_TABLE} d join ${PROJECTS_TABLE} p on p.id = d.project_id where d.id = $1 for update of d`,
      [id],
      client,
    );
    if (!before) throw new NotFoundError();
    if (input.clientVisible !== before.client_visible) assertCan(actor, "deliverables:publish");
    const newFile = input.file && input.file.path !== before.file_path ? input.file : null;
    const stored = newFile ? await checkUpload(before.client_id, "deliverables", newFile.path) : null;
    const resubmitted = input.status === "awaiting_approval" && before.status !== "awaiting_approval";
    const closed = resubmitted || (input.status === "approved" && before.status !== "approved");
    await query(
      `update ${DELIVERABLES_TABLE} set title = $2, description = $3, status = $4, due_date = $5, internal_notes = $6, client_visible = $7,
         file_path = coalesce($8, file_path), file_name = coalesce($9, file_name), file_size = coalesce($10, file_size),
         version = version + case when $8::text is not null and file_path is not null then 1 else 0 end,
         submitted_at = case when $11 then now() else submitted_at end,
         responded_at = case when $12 then null else responded_at end,
         client_note = case when $12 then null else client_note end,
         client_file_path = case when $12 then null else client_file_path end,
         client_file_name = case when $12 then null else client_file_name end,
         client_file_size = case when $12 then null else client_file_size end,
         approved_at = case when $4 = 'approved' then coalesce(approved_at, now()) else null end
       where id = $1`,
      [
        id,
        input.title,
        input.description,
        input.status,
        input.dueDate,
        input.internalNotes,
        input.clientVisible,
        newFile?.path ?? null,
        newFile?.filename ?? null,
        stored ? Math.max(stored.size, 1) : null,
        resubmitted,
        closed,
      ],
      client,
    );
    const requestFiles = closed
      ? await query<{ file_path: string | null }>(`delete from ${DELIVERABLE_REQUESTS_TABLE} where deliverable_id = $1 returning file_path`, [id], client)
      : [];
    const what =
      before.status !== input.status
        ? `Marked “${input.title}” ${staffDeliverableLabels[input.status].toLowerCase()}`
        : newFile
          ? `Uploaded a new version of “${input.title}”`
          : `Edited deliverable “${input.title}”`;
    await logActivity(client, actor, { action: before.status !== input.status ? "status" : "update", entityType: "deliverable", entityId: id, projectId: before.project_id, summary: what });
    const asked = (resubmitted || (input.clientVisible && !before.client_visible)) && (await askClient(client, before.client_id, before.project_id, input.title, input.clientVisible, input.status));
    const old = [newFile ? before.file_path : null, closed ? before.client_file_path : null, ...requestFiles.map((request) => request.file_path)];
    return { old: old.filter((path): path is string => Boolean(path)), asked, projectId: before.project_id };
  });
  if (saved.old.length) await removeObjects(privateBucket(), saved.old).catch((error) => console.error("[files] could not remove the old version", error));
  if (saved.asked) await sendDeliverableEmail(actor, saved.projectId, input.title);
}

/** Shows a deliverable in the portal, or hides it. */
export async function setDeliverableVisible(actor: AdminActor, id: string, visible: boolean): Promise<void> {
  assertCan(actor, "deliverables:publish");
  const shared = await transaction(async (client) => {
    const row = await queryOne<{ title: string; project_id: string; client_id: string; status: DeliverableStatus }>(
      `update ${DELIVERABLES_TABLE} d set client_visible = $2 from ${PROJECTS_TABLE} p
       where d.id = $1 and p.id = d.project_id returning d.title, d.project_id, p.client_id, d.status`,
      [id, visible],
      client,
    );
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, {
      action: visible ? "publish" : "unpublish",
      entityType: "deliverable",
      entityId: id,
      projectId: row.project_id,
      summary: visible ? `Shared “${row.title}” with the client` : `Hid “${row.title}” from the client`,
    });
    return (await askClient(client, row.client_id, row.project_id, row.title, visible, row.status)) ? row : null;
  });
  if (shared) await sendDeliverableEmail(actor, shared.project_id, shared.title);
}

export async function deleteDeliverable(actor: AdminActor, id: string): Promise<void> {
  assertCan(actor, "deliverables:delete");
  const paths = await transaction(async (client) => {
    // Its requests for more changes go with it; their files are collected first.
    const requestFiles = await query<{ file_path: string }>(`select file_path from ${DELIVERABLE_REQUESTS_TABLE} where deliverable_id = $1 and file_path is not null`, [id], client);
    const row = await queryOne<{ title: string; project_id: string; file_path: string | null; client_file_path: string | null }>(
      `delete from ${DELIVERABLES_TABLE} where id = $1 returning title, project_id, file_path, client_file_path`,
      [id],
      client,
    );
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, { action: "delete", entityType: "deliverable", entityId: id, projectId: row.project_id, summary: `Deleted deliverable “${row.title}”` });
    return [row.file_path, row.client_file_path, ...requestFiles.map((request) => request.file_path)].filter((path): path is string => Boolean(path));
  });
  if (paths.length) await removeObjects(privateBucket(), paths).catch((error) => console.error("[files] could not remove a deliverable's file", error));
}

/** A two-minute link to a deliverable's file, or to the file the client attached when asking for changes ("client"); null when there is none. */
export async function getStaffDeliverableUrl(actor: AdminActor, id: string, which: "deliverable" | "client" = "deliverable"): Promise<string | null> {
  assertCan(actor, "deliverables:view");
  const row = await queryOne<{ file_path: string | null; file_name: string | null; client_file_path: string | null; client_file_name: string | null }>(
    `select file_path, file_name, client_file_path, client_file_name from ${DELIVERABLES_TABLE} where id = $1`,
    [id],
  );
  const [path, name] = which === "client" ? [row?.client_file_path, row?.client_file_name] : [row?.file_path, row?.file_name];
  if (!path) return null;
  return signedDownloadUrl(privateBucket(), path, name ?? "deliverable", 120);
}

/** A two-minute link to the file the client attached to one of their requests for more changes; null when there is none. */
export async function getStaffRequestFileUrl(actor: AdminActor, deliverableId: string, requestId: string): Promise<string | null> {
  assertCan(actor, "deliverables:view");
  const row = await queryOne<{ file_path: string | null; file_name: string | null }>(
    `select file_path, file_name from ${DELIVERABLE_REQUESTS_TABLE} where deliverable_id = $1 and id = $2`,
    [deliverableId, requestId],
  );
  return row?.file_path ? signedDownloadUrl(privateBucket(), row.file_path, row.file_name ?? "file", 120) : null;
}

// --- Documents ----------------------------------------------------------------

export async function listProjectDocuments(actor: AdminActor, projectId: string): Promise<StaffDocument[]> {
  assertCan(actor, "projects:view");
  const rows = await query<StaffDocumentRow>(
    `select d.id, d.title, d.category, d.filename, d.size_bytes, d.client_visible, ${sharedByClient("d")} as from_client, u.name as uploaded_by_name, d.created_at
     from ${CLIENT_DOCUMENTS_TABLE} d left join ${USERS_TABLE} u on u.id = d.uploaded_by
     where d.project_id = $1 order by d.created_at desc`,
    [projectId],
  );
  return rows.map(toStaffDocument);
}

export async function createDocument(actor: AdminActor, projectId: string, input: DocumentInput): Promise<void> {
  assertCan(actor, "projects:edit");
  await transaction(async (client) => {
    const project = await projectClient(client, projectId);
    const file = input.file!;
    const stored = await checkUpload(project.clientId, "documents", file.path);
    const row = await queryOne<{ id: string }>(
      `insert into ${CLIENT_DOCUMENTS_TABLE} (client_id, project_id, title, category, path, filename, mime_type, size_bytes, client_visible, uploaded_by)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) returning id`,
      [project.clientId, projectId, input.title, input.category, file.path, file.filename, stored.mimeType, Math.max(stored.size, 1), input.clientVisible, actor.userId],
      client,
    );
    if (!row) throw new Error("Insert returned no row");
    await logActivity(client, actor, { action: "upload", entityType: "document", entityId: row.id, projectId, summary: `Uploaded “${input.title}”` });
    if (input.clientVisible) {
      await notifyClient(client, project.clientId, { type: "system", title: `New document: ${input.title}`, message: project.name, link: "/portal/documents" }, projectId);
    }
  });
}

export async function setDocumentVisible(actor: AdminActor, id: string, visible: boolean): Promise<void> {
  assertCan(actor, "projects:edit");
  await transaction(async (client) => {
    const row = await queryOne<{ title: string; project_id: string | null; client_id: string }>(
      `update ${CLIENT_DOCUMENTS_TABLE} set client_visible = $2 where id = $1 returning title, project_id, client_id`,
      [id, visible],
      client,
    );
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, {
      action: visible ? "publish" : "unpublish",
      entityType: "document",
      entityId: id,
      projectId: row.project_id,
      summary: visible ? `Shared “${row.title}” with the client` : `Hid “${row.title}” from the client`,
    });
    if (visible) await notifyClient(client, row.client_id, { type: "system", title: `New document: ${row.title}`, link: "/portal/documents" }, row.project_id);
  });
}

export async function deleteDocument(actor: AdminActor, id: string): Promise<void> {
  assertCan(actor, "projects:edit");
  const path = await transaction(async (client) => {
    const row = await queryOne<{ title: string; project_id: string | null; path: string }>(
      `delete from ${CLIENT_DOCUMENTS_TABLE} where id = $1 returning title, project_id, path`,
      [id],
      client,
    );
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, { action: "delete", entityType: "document", entityId: id, projectId: row.project_id, summary: `Deleted “${row.title}”` });
    return row.path;
  });
  await removeObjects(privateBucket(), [path]).catch((error) => console.error("[files] could not remove a document", error));
}

export async function getStaffDocumentUrl(actor: AdminActor, id: string): Promise<string | null> {
  assertCan(actor, "projects:view");
  const row = await queryOne<{ path: string; filename: string }>(`select path, filename from ${CLIENT_DOCUMENTS_TABLE} where id = $1`, [id]);
  return row ? signedDownloadUrl(privateBucket(), row.path, row.filename, 120) : null;
}
