import "server-only";
import { randomUUID } from "node:crypto";
import { documentVisibilities, HR_DOCUMENT_RULES, PREVIEWABLE_TYPES } from "@/config/hiring";
import { query, queryOne, transaction } from "@/lib/db";
import { ConflictError, NotFoundError, PermissionError, rethrowUnique } from "@/lib/errors";
import { assertCan, can } from "@/lib/permissions";
import { createSignedUpload, privateBucket, removeObjects, signedDownloadUrl, signedViewUrl } from "@/lib/storage";
import { checkStoredUpload, safeFileName } from "@/lib/stored-upload";
import { JOB_OPENINGS_TABLE } from "@/models/content";
import { DEPARTMENTS_TABLE, HR_DOCUMENTS_TABLE, HR_FOLDERS_TABLE, INTERVIEW_PARTICIPANTS_TABLE, INTERVIEWS_TABLE, toHrDocument, toHrFolder } from "@/models/hiring";
import { JOB_APPLICATIONS_TABLE } from "@/models/inbox";
import { USERS_TABLE } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import { searchPatterns } from "@/services/search";
import type { AdminActor } from "@/types/auth";
import type { SelectOption } from "@/types/common";
import type { Queryable } from "@/types/db";
import type { FolderView, HrDocumentAccessRow } from "@/types/hiring";
import type { DocumentVisibility, FolderCrumb, HrDocument, HrDocumentRow, HrFolderRow } from "@/types/models/hiring";
import type { SignedUpload } from "@/types/services";
import type { DocumentDetailsInput, DocumentSearchInput, DocumentUploadInput, FolderInput } from "@/types/validations";

const FOLDER = "hr_folder";
const DOCUMENT = "hr_document";

/** Every HR file lives under this folder of the private bucket. */
const STORAGE_FOLDER = "hr/";

/** What one person may open: admins everything, HR documents access everything but admin-only. */
const visibilitiesFor = (actor: AdminActor): DocumentVisibility[] =>
  actor.role === "admin" ? ["hr_only", "admin_only", "interviewer_limited"] : ["hr_only", "interviewer_limited"];

/** Only admins can make something admin-only, or change something that already is. */
function assertCanSet(actor: AdminActor, visibility: DocumentVisibility): void {
  if (visibility === "admin_only" && actor.role !== "admin") throw new PermissionError("Only admins can make a folder or file admin-only.");
}

/**
 * The folders someone can see: a folder is hidden when it, or any folder above it, is shut to them. `$1` holds the
 * visibilities they may open.
 */
const visibleFolders = `
  with recursive visible as (
    select id from ${HR_FOLDERS_TABLE} where parent_id is null and visibility = any($1::text[])
    union all
    select f.id from ${HR_FOLDERS_TABLE} f join visible v on f.parent_id = v.id where f.visibility = any($1::text[])
  )`;

const selectFolder = `
  select f.*, d.name as department_name, j.title as job_title,
    (select count(*)::int from ${HR_FOLDERS_TABLE} c where c.parent_id = f.id and c.id in (select id from visible)) as folder_count,
    (select count(*)::int from ${HR_DOCUMENTS_TABLE} x where x.folder_id = f.id and x.visibility = any($1::text[])) as document_count
  from ${HR_FOLDERS_TABLE} f
  left join ${DEPARTMENTS_TABLE} d on d.id = f.department_id
  left join ${JOB_OPENINGS_TABLE} j on j.id = f.job_id`;

const selectDocument = `
  select x.*, f.name as folder_name, a.name as candidate_name, j.title as job_title, u.name as uploaded_by_name
  from ${HR_DOCUMENTS_TABLE} x
  join ${HR_FOLDERS_TABLE} f on f.id = x.folder_id
  left join ${JOB_APPLICATIONS_TABLE} a on a.id = x.application_id
  left join ${JOB_OPENINGS_TABLE} j on j.id = x.job_id
  left join ${USERS_TABLE} u on u.id = x.uploaded_by`;

/** True when the folder exists and the person can see it and everything above it. */
async function folderVisible(actor: AdminActor, folderId: string, client?: Queryable): Promise<boolean> {
  const row = await queryOne<{ id: string }>(`${visibleFolders} select id from visible where id = $2`, [visibilitiesFor(actor), folderId], client);
  return Boolean(row);
}

async function assertFolder(actor: AdminActor, folderId: string, client?: Queryable): Promise<void> {
  if (!(await folderVisible(actor, folderId, client))) throw new NotFoundError();
}

/** The path from the top to a folder, top first. */
async function folderCrumbs(folderId: string): Promise<FolderCrumb[]> {
  return query<FolderCrumb>(
    `with recursive up as (
       select id, name, parent_id, 0 as depth from ${HR_FOLDERS_TABLE} where id = $1
       union all
       select f.id, f.name, f.parent_id, up.depth + 1 from ${HR_FOLDERS_TABLE} f join up on f.id = up.parent_id
     )
     select id, name from up order by depth desc`,
    [folderId],
  );
}

// --- Reads -------------------------------------------------------------------------

/**
 * One folder's folders and files, or the top level's folders. With a search or a tag it looks through every folder
 * the person can see instead. Only HR documents access opens the manager.
 */
export async function getFolderView(actor: AdminActor, filters: Partial<DocumentSearchInput>): Promise<FolderView | null> {
  assertCan(actor, "hrdocs:view");
  const allowed = visibilitiesFor(actor);
  const searching = Boolean(filters.q || filters.tag);
  const folderId = filters.folder ?? null;
  if (folderId && !(await folderVisible(actor, folderId))) return null;

  const tags = query<{ tag: string }>(
    `${visibleFolders}
     select distinct unnest(x.tags) as tag from ${HR_DOCUMENTS_TABLE} x
     where x.folder_id in (select id from visible) and x.visibility = any($1::text[]) order by tag limit 100`,
    [allowed],
  );

  if (searching) {
    const params: unknown[] = [allowed];
    const where = ["x.folder_id in (select id from visible)", "x.visibility = any($1::text[])"];
    if (filters.q) {
      params.push(searchPatterns(filters.q));
      where.push(`concat_ws(' ', x.filename, a.name, j.title, array_to_string(x.tags, ' ')) ilike all ($${params.length})`);
    }
    if (filters.tag) {
      params.push(filters.tag.toLowerCase());
      where.push(`$${params.length} = any(x.tags)`);
    }
    const folderParams: unknown[] = [allowed];
    const folderWhere = ["f.id in (select id from visible)"];
    if (filters.q) {
      folderParams.push(searchPatterns(filters.q));
      folderWhere.push(`f.name ilike all ($${folderParams.length})`);
    }
    const [documents, folders, tagRows] = await Promise.all([
      query<HrDocumentRow>(`${visibleFolders} ${selectDocument} where ${where.join(" and ")} order by x.updated_at desc limit 200`, params),
      filters.tag ? Promise.resolve([]) : query<HrFolderRow>(`${visibleFolders} ${selectFolder} where ${folderWhere.join(" and ")} order by lower(f.name) limit 50`, folderParams),
      tags,
    ]);
    return { folder: null, crumbs: [], folders: folders.map(toHrFolder), documents: documents.map(toHrDocument), tags: tagRows.map((row) => row.tag), searching };
  }

  const [folder, folders, documents, crumbs, tagRows] = await Promise.all([
    folderId ? queryOne<HrFolderRow>(`${visibleFolders} ${selectFolder} where f.id = $2`, [allowed, folderId]) : Promise.resolve(null),
    query<HrFolderRow>(
      `${visibleFolders} ${selectFolder} where f.id in (select id from visible) and f.parent_id ${folderId ? "= $2" : "is null"} order by lower(f.name)`,
      folderId ? [allowed, folderId] : [allowed],
    ),
    folderId
      ? query<HrDocumentRow>(`${selectDocument} where x.folder_id = $2 and x.visibility = any($1::text[]) order by lower(x.filename)`, [allowed, folderId])
      : Promise.resolve([]),
    folderId ? folderCrumbs(folderId) : Promise.resolve([]),
    tags,
  ]);
  return {
    folder: folder ? toHrFolder(folder) : null,
    crumbs,
    folders: folders.map(toHrFolder),
    documents: documents.map(toHrDocument),
    tags: tagRows.map((row) => row.tag),
    searching: false,
  };
}

/** Every folder the person can see as "Parent / Child", for the move and upload pickers. */
export async function listFolderOptions(actor: AdminActor): Promise<SelectOption[]> {
  assertCan(actor, "hrdocs:view");
  const rows = await query<{ id: string; name: string; parent_id: string | null }>(
    `${visibleFolders} select f.id, f.name, f.parent_id from ${HR_FOLDERS_TABLE} f where f.id in (select id from visible)`,
    [visibilitiesFor(actor)],
  );
  const byId = new Map(rows.map((row) => [row.id, row]));
  const path = (id: string): string => {
    const names: string[] = [];
    for (let row = byId.get(id); row; row = row.parent_id ? byId.get(row.parent_id) : undefined) names.unshift(row.name);
    return names.join(" / ");
  };
  return rows.map((row) => ({ value: row.id, label: path(row.id) })).sort((a, b) => a.label.localeCompare(b.label));
}

/**
 * A candidate's files, for their profile and their interviews. HR documents access sees what its role allows; an
 * interviewer on one of the candidate's interviews sees the files marked "HR and interviewers"; anyone else, nothing.
 */
export async function listApplicantDocuments(actor: AdminActor, applicationId: string): Promise<HrDocument[]> {
  if (can(actor, "hrdocs:view")) {
    const rows = await query<HrDocumentRow>(
      `${visibleFolders} ${selectDocument} where x.application_id = $2 and x.folder_id in (select id from visible) and x.visibility = any($1::text[])
       order by x.created_at desc`,
      [visibilitiesFor(actor), applicationId],
    );
    return rows.map(toHrDocument);
  }
  if (!(await interviewsCandidate(actor, applicationId))) return [];
  // Their files, in any folder with nothing admin-only above it.
  const rows = await query<HrDocumentRow>(
    `${visibleFolders} ${selectDocument}
     where x.application_id = $2 and x.visibility = 'interviewer_limited' and x.folder_id in (select id from visible)
     order by x.created_at desc`,
    [["hr_only", "interviewer_limited"], applicationId],
  );
  return rows.map(toHrDocument);
}

/** True when the person interviews the candidate in any round. */
async function interviewsCandidate(actor: AdminActor, applicationId: string): Promise<boolean> {
  const row = await queryOne<{ yes: boolean }>(
    `select exists (
       select 1 from ${INTERVIEWS_TABLE} i join ${INTERVIEW_PARTICIPANTS_TABLE} p on p.interview_id = i.id
       where i.application_id = $1 and p.user_id = $2
     ) as yes`,
    [applicationId, actor.userId],
  );
  return Boolean(row?.yes);
}

// --- Folders -----------------------------------------------------------------------

const folderTaken = "A folder with that name is already here.";

export async function createFolder(actor: AdminActor, parentId: string | null, input: FolderInput): Promise<string> {
  assertCan(actor, "hrdocs:create");
  assertCanSet(actor, input.visibility);
  return transaction(async (client) => {
    if (parentId) await assertFolder(actor, parentId, client);
    const row = await queryOne<{ id: string }>(
      `insert into ${HR_FOLDERS_TABLE} (parent_id, name, visibility, department_id, job_id, created_by) values ($1, $2, $3, $4, $5, $6) returning id`,
      [parentId, input.name, input.visibility, input.departmentId ?? null, input.jobId ?? null, actor.userId],
      client,
    ).catch((error: unknown) => rethrowUnique(error, "name", folderTaken));
    if (!row) throw new ConflictError("The folder couldn’t be made. Try again.");
    await logActivity(client, actor, { action: "create", entityType: FOLDER, entityId: row.id, summary: `Made the folder “${input.name}”` });
    return row.id;
  });
}

/** Renames a folder and changes who sees it or what it is for. */
export async function updateFolder(actor: AdminActor, id: string, input: FolderInput): Promise<void> {
  assertCan(actor, "hrdocs:edit");
  assertCanSet(actor, input.visibility);
  await transaction(async (client) => {
    await assertFolder(actor, id, client);
    const before = await queryOne<{ name: string; visibility: DocumentVisibility }>(`select name, visibility from ${HR_FOLDERS_TABLE} where id = $1 for update`, [id], client);
    if (!before) throw new NotFoundError();
    assertCanSet(actor, before.visibility);
    await query(
      `update ${HR_FOLDERS_TABLE} set name = $2, visibility = $3, department_id = $4, job_id = $5 where id = $1`,
      [id, input.name, input.visibility, input.departmentId ?? null, input.jobId ?? null],
      client,
    ).catch((error: unknown) => rethrowUnique(error, "name", folderTaken));
    const changes = [
      before.name !== input.name ? `renamed “${before.name}” to “${input.name}”` : `updated “${input.name}”`,
      before.visibility !== input.visibility ? `now visible to ${documentVisibilities[input.visibility].label}` : "",
    ].filter(Boolean);
    await logActivity(client, actor, { action: "update", entityType: FOLDER, entityId: id, summary: `Folder ${changes.join(", ")}` });
  });
}

/** Moves a folder under another, or to the top. A folder can't go inside itself or one of its own folders. */
export async function moveFolder(actor: AdminActor, id: string, target: string | "root"): Promise<void> {
  assertCan(actor, "hrdocs:edit");
  const parentId = target === "root" ? null : target;
  await transaction(async (client) => {
    await assertFolder(actor, id, client);
    if (parentId) {
      await assertFolder(actor, parentId, client);
      const inside = await queryOne<{ yes: boolean }>(
        `with recursive down as (
           select id from ${HR_FOLDERS_TABLE} where id = $1
           union all
           select f.id from ${HR_FOLDERS_TABLE} f join down on f.parent_id = down.id
         )
         select exists (select 1 from down where id = $2) as yes`,
        [id, parentId],
        client,
      );
      if (inside?.yes) throw new ConflictError("A folder can’t go inside itself or one of its own folders.", "folderId");
    }
    const row = await queryOne<{ name: string }>(
      `update ${HR_FOLDERS_TABLE} set parent_id = $2 where id = $1 returning name`,
      [id, parentId],
      client,
    ).catch((error: unknown) => rethrowUnique(error, "folderId", "A folder with that name is already there."));
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, { action: "update", entityType: FOLDER, entityId: id, summary: `Moved the folder “${row.name}”` });
  });
}

/** Deletes a folder with every folder and file in it; the files leave storage once the change is saved. */
export async function deleteFolder(actor: AdminActor, id: string): Promise<string | null> {
  assertCan(actor, "hrdocs:delete");
  const { paths, parentId } = await transaction(async (client) => {
    await assertFolder(actor, id, client);
    const tree = await query<{ storage_path: string; visibility: DocumentVisibility }>(
      `with recursive down as (
         select id from ${HR_FOLDERS_TABLE} where id = $1
         union all
         select f.id from ${HR_FOLDERS_TABLE} f join down on f.parent_id = down.id
       )
       select x.storage_path, x.visibility from ${HR_DOCUMENTS_TABLE} x where x.folder_id in (select id from down)`,
      [id],
      client,
    );
    if (actor.role !== "admin" && tree.some((file) => file.visibility === "admin_only")) {
      throw new PermissionError("This folder holds admin-only files. Ask an admin to delete it.");
    }
    const row = await queryOne<{ name: string; parent_id: string | null }>(`delete from ${HR_FOLDERS_TABLE} where id = $1 returning name, parent_id`, [id], client);
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, {
      action: "delete",
      entityType: FOLDER,
      entityId: id,
      summary: `Deleted the folder “${row.name}”${tree.length ? ` and ${tree.length} file${tree.length === 1 ? "" : "s"} in it` : ""}`,
    });
    return { paths: tree.map((file) => file.storage_path), parentId: row.parent_id };
  });
  await removeObjects(privateBucket(), paths).catch((error: unknown) => console.error("[hr-documents] could not remove deleted files", error));
  return parentId;
}

// --- Files ---------------------------------------------------------------------------

/** A one-time upload link for a file going into a folder, under its own storage folder so names never clash. */
export async function createDocumentUpload(actor: AdminActor, folderId: string, filename: string): Promise<SignedUpload> {
  assertCan(actor, "hrdocs:create");
  await assertFolder(actor, folderId);
  return createSignedUpload(privateBucket(), `${STORAGE_FOLDER}${randomUUID()}/${safeFileName(filename, "document")}`);
}

/** Files an uploaded file once storage confirms its type and size. */
export async function saveDocument(actor: AdminActor, folderId: string, input: DocumentUploadInput): Promise<string> {
  assertCan(actor, "hrdocs:create");
  assertCanSet(actor, input.visibility);
  await assertFolder(actor, folderId);
  const info = await checkStoredUpload(input.file.path, STORAGE_FOLDER, HR_DOCUMENT_RULES);
  return transaction(async (client) => {
    const row = await queryOne<{ id: string }>(
      `insert into ${HR_DOCUMENTS_TABLE} (folder_id, storage_path, filename, mime_type, size_bytes, application_id, job_id, tags, visibility, uploaded_by)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) returning id`,
      [folderId, input.file.path, input.file.filename, info.mimeType.split(";")[0]!.trim(), info.size, input.applicationId ?? null, input.jobId ?? null, input.tags, input.visibility, actor.userId],
      client,
    ).catch((error: unknown) => rethrowUnique(error, "file", "That file is already filed. Upload it again."));
    if (!row) throw new ConflictError("The file couldn’t be saved. Try again.");
    await logActivity(client, actor, {
      action: "upload",
      entityType: DOCUMENT,
      entityId: row.id,
      summary: `Uploaded “${input.file.filename}”`,
      metadata: input.applicationId ? { applicationId: input.applicationId } : {},
    });
    return row.id;
  });
}

/** A file, locked, if the person can see it and its folder. */
async function lockDocument(actor: AdminActor, id: string, client: Queryable): Promise<HrDocumentAccessRow> {
  const row = await queryOne<HrDocumentAccessRow>(
    `select filename, storage_path, mime_type, visibility, application_id, folder_id from ${HR_DOCUMENTS_TABLE} where id = $1 for update`,
    [id],
    client,
  );
  if (!row || !visibilitiesFor(actor).includes(row.visibility) || !(await folderVisible(actor, row.folder_id, client))) throw new NotFoundError();
  return row;
}

/** Renames a file, retags it, changes who sees it, or ties it to a candidate or job. */
export async function updateDocument(actor: AdminActor, id: string, input: DocumentDetailsInput): Promise<void> {
  assertCan(actor, "hrdocs:edit");
  assertCanSet(actor, input.visibility);
  await transaction(async (client) => {
    const before = await lockDocument(actor, id, client);
    await query(
      `update ${HR_DOCUMENTS_TABLE} set filename = $2, tags = $3, visibility = $4, application_id = $5, job_id = $6 where id = $1`,
      [id, input.filename, input.tags, input.visibility, input.applicationId ?? null, input.jobId ?? null],
      client,
    );
    await logActivity(client, actor, {
      action: "update",
      entityType: DOCUMENT,
      entityId: id,
      summary: before.filename === input.filename ? `Updated “${input.filename}”` : `Renamed “${before.filename}” to “${input.filename}”`,
      metadata: input.applicationId ?? before.application_id ? { applicationId: input.applicationId ?? before.application_id } : {},
    });
  });
}

/** Moves a file to another folder. */
export async function moveDocument(actor: AdminActor, id: string, folderId: string): Promise<void> {
  assertCan(actor, "hrdocs:edit");
  await transaction(async (client) => {
    const before = await lockDocument(actor, id, client);
    await assertFolder(actor, folderId, client);
    await query(`update ${HR_DOCUMENTS_TABLE} set folder_id = $2 where id = $1`, [id, folderId], client);
    await logActivity(client, actor, { action: "update", entityType: DOCUMENT, entityId: id, summary: `Moved “${before.filename}” to another folder` });
  });
}

/** Swaps a file for a newer version, keeping its name, tags and links; the old version leaves storage. */
export async function replaceDocument(actor: AdminActor, id: string, path: string): Promise<void> {
  assertCan(actor, "hrdocs:edit");
  const info = await checkStoredUpload(path, STORAGE_FOLDER, HR_DOCUMENT_RULES);
  const old = await transaction(async (client) => {
    const before = await lockDocument(actor, id, client);
    await query(
      `update ${HR_DOCUMENTS_TABLE} set storage_path = $2, mime_type = $3, size_bytes = $4 where id = $1`,
      [id, path, info.mimeType.split(";")[0]!.trim(), info.size],
      client,
    );
    await logActivity(client, actor, {
      action: "upload",
      entityType: DOCUMENT,
      entityId: id,
      summary: `Uploaded a new version of “${before.filename}”`,
      metadata: before.application_id ? { applicationId: before.application_id } : {},
    });
    return before.storage_path;
  });
  await removeObjects(privateBucket(), [old]).catch((error: unknown) => console.error("[hr-documents] could not remove the old version", error));
}

/** Deletes a file; it leaves storage once the change is saved. Returns its folder. */
export async function deleteDocument(actor: AdminActor, id: string): Promise<string> {
  assertCan(actor, "hrdocs:delete");
  const removed = await transaction(async (client) => {
    const before = await lockDocument(actor, id, client);
    await query(`delete from ${HR_DOCUMENTS_TABLE} where id = $1`, [id], client);
    await logActivity(client, actor, {
      action: "delete",
      entityType: DOCUMENT,
      entityId: id,
      summary: `Deleted “${before.filename}”`,
      metadata: before.application_id ? { applicationId: before.application_id } : {},
    });
    return before;
  });
  await removeObjects(privateBucket(), [removed.storage_path]).catch((error: unknown) => console.error("[hr-documents] could not remove a deleted file", error));
  return removed.folder_id;
}

/**
 * A short-lived link to a file, after checking the person may open it: HR documents access as its role allows, or
 * an interviewer of the candidate for files marked "HR and interviewers". Every download and preview is logged.
 * Previews are for PDFs and images; anything else downloads.
 */
export async function documentLink(actor: AdminActor, id: string, mode: "download" | "preview"): Promise<string> {
  const row = await queryOne<HrDocumentAccessRow>(
    `select filename, storage_path, mime_type, visibility, application_id, folder_id from ${HR_DOCUMENTS_TABLE} where id = $1`,
    [id],
  );
  if (!row) throw new NotFoundError();
  const asHr = can(actor, "hrdocs:view") && visibilitiesFor(actor).includes(row.visibility) && (await folderVisible(actor, row.folder_id));
  const asInterviewer =
    !asHr &&
    row.visibility === "interviewer_limited" &&
    row.application_id !== null &&
    (await listApplicantDocuments(actor, row.application_id)).some((document) => document.id === id);
  if (!asHr && !asInterviewer) throw new NotFoundError();
  const preview = mode === "preview" && PREVIEWABLE_TYPES.includes(row.mime_type);
  const url = preview ? await signedViewUrl(privateBucket(), row.storage_path) : await signedDownloadUrl(privateBucket(), row.storage_path, row.filename);
  await transaction((client) =>
    logActivity(client, actor, {
      action: "download",
      entityType: DOCUMENT,
      entityId: id,
      summary: `${preview ? "Opened" : "Downloaded"} “${row.filename}”`,
      metadata: row.application_id ? { applicationId: row.application_id } : {},
    }),
  );
  return url;
}
