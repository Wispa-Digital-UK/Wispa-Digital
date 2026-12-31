import "server-only";
import { EXPORT_DAYS, EXPORTS_KEPT, LIST_FILE, NOTE_FILE } from "@/config/drive";
import { candidateSheet, exportSheets, movedSheet } from "@/lib/backup-sheets";
import { zonedParts } from "@/lib/dates";
import { query, queryOne } from "@/lib/db";
import { DriveError, hasFault } from "@/lib/drive-error";
import { workbook } from "@/lib/xlsx";
import { DRIVE_FILES_TABLE } from "@/models/drive";
import { backupTables, candidateList } from "@/services/backup-tables";
import { ensureFolder } from "@/services/drive-folders";
import type { DriveFileKind, DriveFileRow, DriveRun, OpenAccount } from "@/types/drive";

/* The Excel files in Drive: the candidate list, the weekly exports, and the note left behind when the list moves. */

const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** Where the Excel files go. They are small, so a full account can still hold them when there is no other. */
const home = (run: DriveRun): OpenAccount | undefined => run.accounts.find((account) => account.status === "active") ?? run.accounts.find((account) => account.status === "full");

/** Makes a new file. As with CVs, its id is saved first. */
async function makeFile(run: DriveRun, account: OpenAccount, kind: DriveFileKind, name: string, body: Buffer): Promise<void> {
  const parent = await ensureFolder(run, account, kind === "export" ? "exports" : "root");
  const [driveId] = await account.api.newIds(1);
  const row = await queryOne<{ id: string }>(`insert into ${DRIVE_FILES_TABLE} (account_id, kind, drive_id, file_name) values ($1, $2, $3, $4) returning id`, [account.id, kind, driveId, name]);
  try {
    await account.api.upload({ id: driveId, name, parent }, body, XLSX);
  } catch (error) {
    if (!hasFault(error, "exists")) {
      if (!hasFault(error, "busy")) await query(`delete from ${DRIVE_FILES_TABLE} where id = $1`, [row?.id]);
      throw error;
    }
  }
  await query(`update ${DRIVE_FILES_TABLE} set status = 'saved', saved_at = now() where id = $1`, [row?.id]);
}

async function dropFile(run: DriveRun, file: Pick<DriveFileRow, "id" | "account_id" | "drive_id">): Promise<void> {
  const account = run.accounts.find((item) => item.id === file.account_id);
  if (!account) return;
  await account.api.remove(file.drive_id);
  await query(`delete from ${DRIVE_FILES_TABLE} where id = $1`, [file.id]);
}

const savedFiles = (kinds: DriveFileKind[]) =>
  query<DriveFileRow>(`select id, account_id, kind, drive_id, file_name, status from ${DRIVE_FILES_TABLE} where kind = any($1::text[]) and status = 'saved' and remove_asked_at is null order by saved_at desc`, [kinds]);

/**
 * Brings the candidate list up to date in the account that is in use. With `fresh`, as a new file: Google keeps the
 * earlier versions of a file for a while, and someone who was removed would still be in those.
 */
export async function saveCandidateList(run: DriveRun, fresh = false): Promise<void> {
  const account = home(run);
  if (!account) {
    // Without an account that answers, the list waits. A removal has to know, as the old list has their name in it.
    if (fresh) throw new DriveError("other", "no account");
    run.failed = true;
    return;
  }
  const body = Buffer.from(workbook([candidateSheet(await candidateList(true), run.layout)]));
  const files = await savedFiles(["list", "note"]);
  const current = fresh ? undefined : files.find((file) => file.kind === "list" && file.account_id === account.id);
  const replaced =
    current !== undefined &&
    (await account.api.replaceContent(current.drive_id, body, XLSX).then(
      () => true,
      async (error: unknown) => {
        if (!hasFault(error, "gone")) throw error;
        await query(`update ${DRIVE_FILES_TABLE} set status = 'missing' where id = $1`, [current.id]);
        return false;
      },
    ));
  if (replaced) await query(`update ${DRIVE_FILES_TABLE} set saved_at = now() where id = $1`, [current.id]);
  else await makeFile(run, account, "list", LIST_FILE, body);

  // The other accounts: a note says where the list went, then the old list goes.
  for (const file of files.filter((item) => item.kind === "list" && item.account_id !== account.id)) {
    const old = run.accounts.find((item) => item.id === file.account_id);
    if (!old) continue;
    for (const note of files.filter((item) => item.kind === "note" && item.account_id === old.id)) await dropFile(run, note);
    await makeFile(run, old, "note", NOTE_FILE, Buffer.from(workbook([movedSheet(account.email)])));
    await dropFile(run, file);
  }
  for (const note of files.filter((item) => item.kind === "note" && item.account_id === account.id)) await dropFile(run, note);
}

/** A full export, in the folder that isn't meant to be shared. */
export async function saveExport(run: DriveRun): Promise<void> {
  const account = home(run);
  if (!account) throw new DriveError("other", "no account");
  const [list, tables] = await Promise.all([candidateList(true), backupTables()]);
  const { day, time } = zonedParts(new Date());
  await makeFile(run, account, "export", `Hiring export ${day} ${time.replace(":", ".")}.xlsx`, Buffer.from(workbook(exportSheets(list, run.layout, tables))));
}

/** The weekly export, when it is due, keeping the last few. */
export async function weeklyExport(run: DriveRun): Promise<void> {
  if (!home(run)) return;
  const recent = await queryOne(`select 1 from ${DRIVE_FILES_TABLE} where kind = 'export' and status = 'saved' and remove_asked_at is null and saved_at > now() - make_interval(days => $1, hours => -1)`, [EXPORT_DAYS]);
  if (!recent) await saveExport(run);
  for (const file of (await savedFiles(["export"])).slice(EXPORTS_KEPT)) await dropFile(run, file);
}
