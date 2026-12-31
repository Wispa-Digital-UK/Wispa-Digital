import "server-only";
import { createHash } from "node:crypto";
import { COPY_BATCH, COPY_WIDTH, NO_SPACE } from "@/config/drive";
import { query, queryOne } from "@/lib/db";
import { DriveError, hasFault } from "@/lib/drive-error";
import { cvFileName, yearKey } from "@/lib/drive-names";
import { uploadType } from "@/lib/file-check";
import { inParallel } from "@/lib/parallel";
import { downloadObject, privateBucket } from "@/lib/storage";
import { plural } from "@/lib/text";
import { CV_PLACE_COLUMNS, CV_PLACE_FROM, DRIVE_ACCOUNTS_TABLE, DRIVE_COPIES_TABLE, hasCopySql } from "@/models/drive";
import { JOB_APPLICATIONS_TABLE } from "@/models/inbox";
import { chooseActive, markFull } from "@/services/drive-accounts";
import { checkAccount, ensureFolder } from "@/services/drive-folders";
import { fileTables } from "@/services/drive-setup";
import type { CopyJob, CopySource, CvPlaceRow, DriveCopyRow, DriveRun, NamedCv, OpenAccount } from "@/types/drive";

/*
 * Copying files, a few at a time: CVs here, HR documents in drive-documents.ts. A copy's id in Drive is chosen and saved before the file is sent, so a run that stops
 * halfway is carried on without a second copy. A copy in Drive is never written over.
 */

export const waitingCount = async (): Promise<number> =>
  (await queryOne<{ total: number }>(`select count(*)::int as total from ${JOB_APPLICATIONS_TABLE} a where a.cv_path is not null and not ${hasCopySql(true)}`))?.total ?? 0;

/** Finds out how uploads ended that an earlier run didn't finish: they are there, or they start again. */
export async function settleUploads(run: DriveRun): Promise<void> {
  for (const table of fileTables(run.documents.on)) {
    // In an account that was disconnected nobody can look, so the file is copied to another one.
    await query(`update ${table} c set status = 'missing' from ${DRIVE_ACCOUNTS_TABLE} d where d.id = c.account_id and d.token is null and c.status = 'uploading'`);
    const rows = await query<Pick<DriveCopyRow, "id" | "account_id" | "drive_id">>(`select id, account_id, drive_id from ${table} where status = 'uploading'`);
    await inParallel(rows, COPY_WIDTH, async (row) => {
      const account = run.accounts.find((item) => item.id === row.account_id);
      if (!account) return;
      const file = await account.api.find(row.drive_id);
      if (file && !file.trashed) await query(`update ${table} set status = 'saved', saved_at = now() where id = $1`, [row.id]);
      else await query(`delete from ${table} where id = $1`, [row.id]);
    });
  }
}

/** The names a batch gets, each different from what is in its folder. */
async function named(account: OpenAccount, rows: CvPlaceRow[]): Promise<NamedCv[]> {
  const keys = rows.map((row) => yearKey(row.job_id, row.applied_on.slice(0, 4)));
  const used = await query<{ folder_key: string; file_name: string }>(
    `select folder_key, lower(file_name) as file_name from ${DRIVE_COPIES_TABLE} where account_id = $1 and folder_key = any($2::text[]) and status <> 'missing'`,
    [account.id, keys],
  );
  const taken = new Map(keys.map((key) => [key, new Set(used.filter((row) => row.folder_key === key).map((row) => row.file_name))]));
  return rows.map((row, index) => ({ ...row, folderKey: keys[index], fileName: cvFileName(row, taken.get(keys[index]) ?? new Set()) }));
}

/** Writes down which copies are about to be made. Someone who was removed a moment ago is left out. */
async function reserve(account: OpenAccount, cvs: NamedCv[]): Promise<CopyJob[]> {
  const ids = await account.api.newIds(cvs.length);
  const rows = await query<{ id: string; application_id: string; drive_id: string }>(
    `insert into ${DRIVE_COPIES_TABLE} (application_id, cv_path, account_id, folder_key, drive_id, file_name)
     select a.id, a.cv_path, $2, n.folder, n.drive, n.name
     from jsonb_to_recordset($1::jsonb) as n(id uuid, path text, folder text, drive text, name text)
     join ${JOB_APPLICATIONS_TABLE} a on a.id = n.id and a.cv_path = n.path
     on conflict do nothing returning id, application_id, drive_id`,
    [JSON.stringify(cvs.map((cv, index) => ({ id: cv.id, path: cv.cv_path, folder: cv.folderKey, drive: ids[index], name: cv.fileName }))), account.id],
  );
  return rows.flatMap((row) => {
    const cv = cvs.find((item) => item.id === row.application_id);
    return cv ? [{ id: cv.id, copyId: row.id, driveId: row.drive_id, path: cv.cv_path, folderKey: cv.folderKey, fileName: cv.fileName, mimeType: uploadType({ name: cv.fileName, type: "" }) }] : [];
  });
}

export const cvSource = (run: DriveRun): CopySource<CvPlaceRow> => ({
  table: DRIVE_COPIES_TABLE,
  skipped: run.skipped,
  onCopied: () => {
    run.copied += 1;
  },
  next: () =>
    query<CvPlaceRow>(
      `select ${CV_PLACE_COLUMNS} from ${CV_PLACE_FROM} where a.cv_path is not null and a.id <> all($1::uuid[]) and not ${hasCopySql()}
       order by a.created_at, a.id limit ${COPY_BATCH}`,
      [[...run.skipped]],
    ),
  reserve: async (account, rows) => reserve(account, await named(account, rows)),
});

/** Copies one file and makes sure all of it arrived. */
async function copyOne<Row>(run: DriveRun, account: OpenAccount, source: CopySource<Row>, job: CopyJob): Promise<void> {
  const forget = () => query(`delete from ${source.table} where id = $1`, [job.copyId]);
  let body: Buffer;
  try {
    body = await downloadObject(privateBucket(), job.path);
  } catch {
    // Never with a name: the log isn't a place for candidates' details.
    console.error("[drive] a file couldn't be read from storage", { table: source.table, id: job.id });
    source.skipped.add(job.id);
    await forget();
    return;
  }
  try {
    const parent = await ensureFolder(run, account, job.folderKey);
    const file = await account.api.upload({ id: job.driveId, name: job.fileName, parent }, body, job.mimeType).catch((error: unknown) => {
      if (hasFault(error, "exists")) return account.api.find(job.driveId);
      throw error;
    });
    if (file?.md5Checksum !== createHash("md5").update(body).digest("hex")) {
      await account.api.remove(job.driveId);
      throw new DriveError("other", "checksum");
    }
  } catch (error) {
    // Google being busy says nothing about whether it arrived, so that one is looked up next time.
    if (!hasFault(error, "busy")) await forget();
    throw error;
  }
  account.used += body.length;
  source.onCopied();
  await query(`update ${source.table} set status = 'saved', saved_at = now(), size_bytes = $2 where id = $1`, [job.copyId, body.length]);
}

/** Copies what is waiting until there is nothing left or the time is up. `between` runs after each batch. */
export async function copyWaiting<Row>(run: DriveRun, source: CopySource<Row>, between: () => Promise<void>): Promise<void> {
  let account = await chooseActive(run);
  let rechecked = false;
  while (Date.now() < run.deadline) {
    const rows = await source.next();
    if (!rows.length || account === "later") return;
    if (!account) {
      run.failed = true;
      run.problems.add(NO_SPACE);
      run.notices.set("no_space", { title: "The hiring backup is waiting", message: "No connected Google account has space for new files. Nothing is lost: they wait until you add another account in Hiring settings.", everyDays: 2 });
      return;
    }
    const target = account;
    const jobs = await source.reserve(target, rows);
    // Nothing could be set aside, so asking again would go round in circles.
    if (!jobs.length) return;
    // One after another, so no folder is made twice.
    let trouble: unknown = null;
    try {
      for (const key of new Set(jobs.map((job) => job.folderKey))) await ensureFolder(run, target, key);
    } catch (error) {
      trouble = error;
      await query(`delete from ${source.table} where id = any($1::uuid[])`, [jobs.map((job) => job.copyId)]);
    }
    if (!trouble) {
      await inParallel(jobs, COPY_WIDTH, async (job) => {
        if (trouble) return void (await query(`delete from ${source.table} where id = $1`, [job.copyId]));
        await copyOne(run, target, source, job).catch((error: unknown) => {
          trouble ??= error;
        });
      });
    }
    if (hasFault(trouble, "full")) {
      account = await markFull(run, target);
    } else if (hasFault(trouble, "gone") && !rechecked) {
      // A folder was deleted while this ran.
      rechecked = true;
      await checkAccount(run, target);
    } else if (trouble) {
      throw trouble;
    } else {
      account = await chooseActive(run);
    }
    await between();
  }
  run.more = true;
}

/** Says how many files couldn't be read, without names: a CV that waits shows it on its own page. */
export function reportSkipped(run: DriveRun): void {
  const report = (key: string, count: number, what: string, title: string) => {
    if (!count) return;
    const text = `${plural(count, what)} couldn’t be opened from storage, so ${count === 1 ? "it isn’t" : "they aren’t"} backed up.`;
    run.problems.add(text);
    run.notices.set(key, { title, message: text, everyDays: 7 });
  };
  report("unreadable", run.skipped.size, "CV file", "Some CVs couldn’t be backed up");
  report("unreadable_documents", run.documents.skipped.size, "HR document", "Some HR documents couldn’t be backed up");
}
