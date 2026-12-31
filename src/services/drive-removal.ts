import "server-only";
import { getPool, query, queryOne } from "@/lib/db";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { plainProblem } from "@/lib/drive-error";
import { DRIVE_ACCOUNTS_TABLE, DRIVE_COPIES_TABLE, DRIVE_DOCUMENTS_TABLE, DRIVE_FILES_TABLE, toDriveTrace } from "@/models/drive";
import { JOB_APPLICATIONS_TABLE } from "@/models/inbox";
import { logActivity } from "@/services/activity-log";
import { saveCandidateList, saveExport } from "@/services/drive-files";
import { documentsTableExists, driveTablesExist, fileTables } from "@/services/drive-setup";
import type { AdminActor } from "@/types/auth";
import type { Queryable } from "@/types/db";
import type { DriveCopyRow, DriveFileRow, DriveRun, DriveTrace, DriveTraceRow } from "@/types/drive";

/*
 * Taking someone out of Google Drive for good: every copy of their CV in every account, and every Excel file that names
 * them, once new ones without them are there. What couldn't be removed stays on the list, with a link, until it is.
 */

const onlyAdmin = (actor: AdminActor) => {
  if (actor.role !== "admin") throw new PermissionError("Only an admin can remove files from Google Drive.");
};

const traceSql = (table: string, kind: DriveTrace["kind"], where: string) =>
  `select c.id, '${kind}' as kind, c.file_name, c.drive_id, d.email, d.token is not null as connected, c.remove_problem, c.created_at
   from ${table} c join ${DRIVE_ACCOUNTS_TABLE} d on d.id = c.account_id where ${where}`;

/** Every copy of these applications' CVs, in every account. One deleted in Drive may still be in its trash, so it counts. */
export async function listCopiesOf(actor: AdminActor, applicationIds: string[]): Promise<DriveTrace[]> {
  onlyAdmin(actor);
  if (!(await driveTablesExist())) return [];
  const rows = await query<DriveTraceRow>(
    `${traceSql(DRIVE_COPIES_TABLE, "copy", `c.application_id in (select a.id from ${JOB_APPLICATIONS_TABLE} a where a.id = any($1::uuid[]) or a.joined_to = any($1::uuid[]))`)} order by d.email, c.created_at`,
    [applicationIds],
  );
  return rows.map(toDriveTrace);
}

/**
 * Marks what has to go from Drive, before the applications themselves are deleted and in the same step. Every list and
 * export goes too: each names everyone. Returns whether there is anything to remove.
 */
export async function askDriveRemoval(client: Queryable, applicationIds: string[]): Promise<boolean> {
  if (!(await driveTablesExist(client))) return false;
  await query(`update ${DRIVE_COPIES_TABLE} set remove_asked_at = now() where application_id = any($1::uuid[])`, [applicationIds], client);
  await query(`update ${DRIVE_FILES_TABLE} set remove_asked_at = now() where kind <> 'note'`, [], client);
  return hasRemovals(client);
}

const anyRow = async (where: string, client?: Queryable): Promise<boolean> =>
  (await queryOne(`${fileTables(await documentsTableExists(client)).map((table) => `select 1 from ${table} where ${where}`).join(" union all ")} limit 1`, [], client)) !== null;

export const hasRemovals = (client?: Queryable) => anyRow("remove_asked_at is not null", client);

/** What was asked for and hasn't been tried yet. */
export const hasUntriedRemovals = () => anyRow("remove_asked_at is not null and remove_problem is null");

/** What was asked for and is still in Drive. */
export async function listLeftToRemove(): Promise<DriveTrace[]> {
  const asked = "c.remove_asked_at is not null";
  const parts = [traceSql(DRIVE_COPIES_TABLE, "copy", asked), traceSql(DRIVE_FILES_TABLE, "file", asked), ...((await documentsTableExists()) ? [traceSql(DRIVE_DOCUMENTS_TABLE, "document", asked)] : [])];
  const rows = await query<DriveTraceRow>(`${parts.join(" union all ")} order by kind, email, created_at`);
  return rows.map(toDriveTrace);
}

/** Copies of people and documents that aren't in the portal any more, though nobody asked for the copies to go. */
export async function listOwnerless(): Promise<DriveTrace[]> {
  const left = "c.remove_asked_at is null and c.status = 'saved'";
  const [cvs, documents] = await Promise.all([
    query<DriveTraceRow>(`${traceSql(DRIVE_COPIES_TABLE, "copy", `c.application_id is null and ${left}`)} order by email, created_at limit 200`),
    documentsTableExists().then((there) => (there ? query<DriveTraceRow>(`${traceSql(DRIVE_DOCUMENTS_TABLE, "document", `c.document_id is null and ${left}`)} order by email, created_at limit 200`) : [])),
  ]);
  return [...cvs, ...documents].map(toDriveTrace);
}

/** Does what was asked for. Something that doesn't work keeps its place on the list, with why. */
export async function finishRemovals(run: DriveRun): Promise<void> {
  const copyRows = (table: string) => query<Pick<DriveCopyRow, "id" | "account_id" | "drive_id">>(`select id, account_id, drive_id from ${table} where remove_asked_at is not null`);
  const [copies, documents, files] = await Promise.all([
    copyRows(DRIVE_COPIES_TABLE),
    run.documents.on ? copyRows(DRIVE_DOCUMENTS_TABLE) : [],
    query<Pick<DriveFileRow, "id" | "account_id" | "drive_id" | "kind">>(`select id, account_id, drive_id, kind from ${DRIVE_FILES_TABLE} where remove_asked_at is not null`),
  ]);
  if (!copies.length && !documents.length && !files.length) return;

  const remove = async (table: string, row: Pick<DriveCopyRow, "id" | "account_id" | "drive_id">) => {
    const account = run.accounts.find((item) => item.id === row.account_id);
    try {
      if (!account) throw new Error("not open");
      await account.api.remove(row.drive_id);
      await query(`delete from ${table} where id = $1`, [row.id]);
    } catch (error) {
      const why = account ? plainProblem(error) : "This account isn’t connected right now. Reconnect it, or delete the file by hand.";
      await query(`update ${table} set remove_problem = $2 where id = $1`, [row.id, why]);
    }
  };
  for (const copy of copies) await remove(DRIVE_COPIES_TABLE, copy);
  for (const copy of documents) await remove(DRIVE_DOCUMENTS_TABLE, copy);

  // A new file first, and only then the old ones: if making it fails, there is still a backup.
  const renew = async (kinds: DriveFileRow["kind"][], make: () => Promise<void>) => {
    const old = files.filter((file) => kinds.includes(file.kind));
    if (!old.length) return;
    try {
      await make();
    } catch (error) {
      console.error("[drive] a new Excel file couldn't be made for a removal", { kinds, error: error instanceof Error ? error.message : "unknown" });
      await query(`update ${DRIVE_FILES_TABLE} set remove_problem = $2 where id = any($1::uuid[])`, [old.map((file) => file.id), `A new file without them couldn’t be made, so this one was kept. ${plainProblem(error)}`]);
      return;
    }
    for (const file of old) await remove(DRIVE_FILES_TABLE, file);
  };
  await renew(["list"], () => saveCandidateList(run, true));
  await renew(["export"], () => saveExport(run));

  if (await hasRemovals()) {
    run.problems.add("Some files that were removed from the portal are still in Google Drive. They are listed below.");
    run.notices.set("left_to_remove", { title: "Some files are still in Google Drive", message: "Some files that were removed from the portal couldn’t be deleted from Google Drive. Open Hiring settings to see what is left.", everyDays: 1 });
  }
}

/** Asks for a copy without an owner to go. */
export async function removeOwnerless(actor: AdminActor, id: string): Promise<void> {
  onlyAdmin(actor);
  const ask = (table: string, owner: string) => queryOne(`update ${table} set remove_asked_at = now() where id = $1 and ${owner} is null returning id`, [id]);
  const row = (await ask(DRIVE_COPIES_TABLE, "application_id")) ?? ((await documentsTableExists()) ? await ask(DRIVE_DOCUMENTS_TABLE, "document_id") : null);
  if (!row) throw new NotFoundError();
}

/** An admin says they deleted a file in Drive themselves, so it comes off the list. */
export async function markRemovedByHand(actor: AdminActor, id: string): Promise<void> {
  onlyAdmin(actor);
  let row: object | null = null;
  for (const table of fileTables(await documentsTableExists())) row ??= await queryOne(`delete from ${table} where id = $1 and remove_asked_at is not null returning id`, [id]);
  if (!row) throw new NotFoundError();
  await logActivity(getPool(), actor, { action: "delete", entityType: "drive_backup", summary: "Marked a file as removed from Google Drive by hand" });
}
