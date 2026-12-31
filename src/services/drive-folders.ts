import "server-only";
import { query } from "@/lib/db";
import { hasFault } from "@/lib/drive-error";
import { driveLayout } from "@/lib/drive-names";
import { inParallel } from "@/lib/parallel";
import { JOB_OPENINGS_TABLE } from "@/models/content";
import { DRIVE_ACCOUNTS_TABLE, DRIVE_COPIES_TABLE, DRIVE_FILES_TABLE, DRIVE_FOLDERS_TABLE, folderNameSql } from "@/models/drive";
import { DEPARTMENTS_TABLE } from "@/models/hiring";
import type { DriveFolderRow, DriveLayout, DrivePlace, DriveRun, LayoutDepartment, LayoutJob, OpenAccount } from "@/types/drive";

/*
 * The folders in Drive. Each is known by Drive's own id, so one that was renamed or moved by hand stays in use. A new name
 * or department in the portal renames or moves the same folder.
 */

const WIDTH = 6;

export async function loadLayout(place: DrivePlace): Promise<DriveLayout> {
  const [departments, jobs] = await Promise.all([
    query<LayoutDepartment>(`select d.id, d.name, ${folderNameSql("d")} as folder from ${DEPARTMENTS_TABLE} d order by d.created_at, d.id`),
    query<LayoutJob>(`select j.id, j.title as name, ${folderNameSql("j")} as folder, j.department_id as "departmentId" from ${JOB_OPENINGS_TABLE} j order by j.created_at, j.id`),
  ]);
  return driveLayout(departments, jobs, place);
}

/** Forgets a folder that is gone from Drive, and everything inside it. New ones are made when they are needed. */
async function forgetFolder(account: OpenAccount, key: string): Promise<void> {
  const keys = [key];
  for (const parent of keys) keys.push(...[...account.folders.values()].filter((folder) => folder.parent_key === parent).map((folder) => folder.key));
  keys.forEach((item) => account.folders.delete(item));
  await query(`delete from ${DRIVE_FOLDERS_TABLE} where account_id = $1 and key = any($2::text[])`, [account.id, keys]);
}

/** Drive's id of a folder, made if it isn't there yet, with the ones above it. */
export async function ensureFolder(run: DriveRun, account: OpenAccount, key: string): Promise<string> {
  const known = account.folders.get(key);
  if (known?.ready) return known.drive_id;
  const parentKey = run.layout.parentOf(key);
  const parent = parentKey ? await ensureFolder(run, account, parentKey) : null;
  let folder = known;
  if (!folder) {
    const [driveId] = await account.api.newIds(1);
    // Saved before it is made: if this stops halfway, the next run makes the same folder, not a second one.
    folder = { key, parent_key: parentKey, drive_id: driveId, name: run.layout.nameOf(key), ready: false };
    await query(`insert into ${DRIVE_FOLDERS_TABLE} (account_id, key, parent_key, drive_id, name) values ($1, $2, $3, $4, $5)`, [account.id, key, parentKey, driveId, folder.name]);
  }
  try {
    await account.api.createFolder({ id: folder.drive_id, name: folder.name, parent });
  } catch (error) {
    if (!hasFault(error, "exists")) throw error;
  }
  await query(`update ${DRIVE_FOLDERS_TABLE} set ready = true where account_id = $1 and key = $2`, [account.id, key]);
  account.folders.set(key, { ...folder, ready: true });
  return folder.drive_id;
}

/** Gives a folder its new name or place, when the portal's changed. A name changed only in Drive is left alone. */
async function syncFolder(run: DriveRun, account: OpenAccount, folder: DriveFolderRow): Promise<void> {
  const { key } = folder;
  const name = run.layout.nameOf(key);
  const parentKey = run.layout.parentOf(key);
  if (parentKey && parentKey !== folder.parent_key) {
    await account.api.move(folder.drive_id, await ensureFolder(run, account, parentKey));
    folder.parent_key = parentKey;
  }
  if (name !== folder.name) {
    await account.api.rename(folder.drive_id, name);
    folder.name = name;
  }
  await query(`update ${DRIVE_FOLDERS_TABLE} set name = $3, parent_key = $4 where account_id = $1 and key = $2`, [account.id, key, folder.name, folder.parent_key]);
}

const outOfDate = (layout: DriveLayout, folder: Pick<DriveFolderRow, "key" | "name" | "parent_key">) =>
  layout.has(folder.key) && (layout.nameOf(folder.key) !== folder.name || layout.parentOf(folder.key) !== folder.parent_key);

/** Whether a folder in Drive still has a name or place the portal has changed since. */
export async function foldersOutOfDate(place: DrivePlace): Promise<boolean> {
  const [layout, folders] = await Promise.all([loadLayout(place), query<DriveFolderRow>(`select f.key, f.name, f.parent_key from ${DRIVE_FOLDERS_TABLE} f join ${DRIVE_ACCOUNTS_TABLE} d on d.id = f.account_id and d.token is not null where f.ready`)]);
  return folders.some((folder) => outOfDate(layout, folder));
}

export async function syncFolders(run: DriveRun): Promise<void> {
  for (const account of run.accounts) {
    for (const folder of [...account.folders.values()].filter((item) => item.ready && outOfDate(run.layout, item))) {
      try {
        await syncFolder(run, account, folder);
      } catch (error) {
        // Deleted in Drive. The daily check deals with what was inside.
        if (!hasFault(error, "gone")) throw error;
        await forgetFolder(account, folder.key);
      }
    }
  }
}

/**
 * Looks for what was deleted in Drive by hand. Those folders are forgotten and those CVs count as not copied, so both are
 * made again. A CV that was only moved or renamed is still there. Nothing is trusted to be gone until Drive is asked for it
 * by name: its list can be a little behind.
 */
export async function checkAccount(run: DriveRun, account: OpenAccount): Promise<void> {
  const there = await account.api.listIds();
  const isGone = async (driveId: string) => {
    if (there.has(driveId)) return false;
    const file = await account.api.find(driveId);
    return !file || file.trashed === true;
  };

  const folders = [...account.folders.values()].filter((folder) => folder.ready);
  const gone = (await inParallel(folders, WIDTH, async (folder) => ((await isGone(folder.drive_id)) ? folder : null))).filter((folder) => folder !== null);
  for (const folder of gone) await forgetFolder(account, folder.key);

  for (const table of [DRIVE_COPIES_TABLE, DRIVE_FILES_TABLE]) {
    const saved = await query<{ id: string; drive_id: string }>(`select id, drive_id from ${table} where account_id = $1 and status = 'saved' and remove_asked_at is null`, [account.id]);
    const missing = (await inParallel(saved, WIDTH, async (row) => ((await isGone(row.drive_id)) ? row.id : null))).filter((id) => id !== null);
    if (!missing.length) continue;
    await query(`update ${table} set status = 'missing' where id = any($1::uuid[])`, [missing]);
    if (table === DRIVE_COPIES_TABLE) {
      run.notices.set(`deleted:${account.id}`, {
        title: "Backup files were deleted in Google Drive",
        message: `${gone.length ? "A folder" : "A CV"} was deleted in ${account.email}. ${missing.length === 1 ? "1 CV is" : `${missing.length} CVs are`} being copied again.`,
        everyDays: 0,
      });
    }
  }
}
