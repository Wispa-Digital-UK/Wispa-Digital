import "server-only";
import { SPACE_FULL, SPACE_WARN } from "@/config/drive";
import { query, transaction } from "@/lib/db";
import { driveApi, freshAccess } from "@/lib/drive-api";
import { BackupStop, DriveError } from "@/lib/drive-error";
import { driveTokenKey, openToken } from "@/lib/drive-token";
import { inParallel } from "@/lib/parallel";
import { ACCOUNT_COLUMNS, DRIVE_ACCOUNTS_TABLE, DRIVE_COPIES_TABLE, DRIVE_FOLDERS_TABLE, hasSpace, percentOf, toDriveAccount } from "@/models/drive";
import type { DriveAbout, DriveAccount, DriveAccountRow, DriveFolderRow, DriveRun, OpenAccount } from "@/types/drive";

/* The connected Google accounts during a run: signing in to each, its space, and which one gets the new CVs. */

export async function listDriveAccounts(): Promise<DriveAccount[]> {
  const rows = await query<DriveAccountRow>(
    `select ${ACCOUNT_COLUMNS}, (select count(*)::int from ${DRIVE_COPIES_TABLE} c where c.account_id = d.id and c.status = 'saved') as copies,
       (select f.drive_id from ${DRIVE_FOLDERS_TABLE} f where f.account_id = d.id and f.key = 'root' and f.ready) as root_folder,
       (select f.drive_id from ${DRIVE_FOLDERS_TABLE} f where f.account_id = d.id and f.key = 'documents' and f.ready) as documents_folder
     from ${DRIVE_ACCOUNTS_TABLE} d order by d.status = 'active' desc, d.connected_at`,
  );
  return rows.map(toDriveAccount);
}

export async function saveSpace(id: string, about: DriveAbout): Promise<void> {
  await query(`update ${DRIVE_ACCOUNTS_TABLE} set email = $2, space_limit = $3, space_used = $4, space_checked_at = now() where id = $1`, [id, about.email, about.limit, Math.round(about.used)]);
}

/** The connection is gone. The account and what we know of its files stay, so it can be reconnected. */
async function markDisconnected(run: DriveRun, account: DriveAccountRow): Promise<void> {
  await query(`update ${DRIVE_ACCOUNTS_TABLE} set token = null, disconnected_at = now(), status = case when status = 'active' then 'old' else status end where id = $1`, [account.id]);
  run.problems.add(`${account.email} is no longer connected. Reconnect it.`);
  run.notices.set(`disconnected:${account.id}`, { title: "A Google Drive account was disconnected", message: `${account.email} is no longer connected to the hiring backup. Open Hiring settings and press Reconnect.`, everyDays: 1 });
}

/** Tells admins once at each limit. After space is freed it can be told again. */
async function warnAboutSpace(run: DriveRun, account: OpenAccount): Promise<void> {
  const percent = percentOf(account.used, account.limit) ?? 0;
  const level = percent >= SPACE_FULL ? SPACE_FULL : percent >= SPACE_WARN ? SPACE_WARN : 0;
  if (level === account.warned) return;
  if (level > account.warned) {
    run.notices.set(`space:${account.id}:${level}`, {
      title: level === SPACE_FULL ? "A Google Drive account is full" : "A Google Drive account is filling up",
      message: level === SPACE_FULL ? `${account.email} is ${percent}% full. New CVs go to the next account with space.` : `${account.email} is ${percent}% full. Add another account soon, so the backup never has to wait.`,
      everyDays: 1,
    });
  }
  account.warned = level;
  await query(`update ${DRIVE_ACCOUNTS_TABLE} set warned = $2 where id = $1`, [account.id, level]);
}

/** Signs in to every connected account. One that doesn't answer is left out of this run; one that was cut off is marked. */
export async function openAccounts(run: DriveRun): Promise<void> {
  const [rows, folders] = await Promise.all([
    query<DriveAccountRow>(`select ${ACCOUNT_COLUMNS} from ${DRIVE_ACCOUNTS_TABLE} d where d.token is not null order by d.connected_at`),
    query<DriveFolderRow & { account_id: string }>(`select account_id, key, parent_key, drive_id, name, ready from ${DRIVE_FOLDERS_TABLE}`),
  ]);
  const key = driveTokenKey();
  const opened = await inParallel(rows, 3, async (row): Promise<OpenAccount | null> => {
    const token = key && row.token ? openToken(key, row.google_id, row.token) : null;
    if (!token) throw new BackupStop("The backup is stopped: the encryption key on the server (DRIVE_TOKEN_KEY) isn’t the one the accounts were connected with. Put the old key back, or reconnect each account.");
    try {
      const api = driveApi(await freshAccess(token));
      const about = await api.about();
      await saveSpace(row.id, about);
      return {
        id: row.id,
        email: about.email,
        status: row.status,
        warned: row.warned,
        limit: about.limit,
        used: about.used,
        api,
        folders: new Map(folders.filter((folder) => folder.account_id === row.id).map((folder) => [folder.key, folder])),
      };
    } catch (error) {
      if (!(error instanceof DriveError)) throw error;
      console.error("[drive] an account couldn't be opened", { account: row.id, reason: error.reason });
      if (error.fault === "setup") throw new BackupStop(`The backup is stopped. ${error.message}`);
      if (error.fault === "signed_out") await markDisconnected(run, row);
      else run.problems.add(`${row.email}: ${error.message}`);
      run.failed = true;
      return null;
    }
  });
  run.accounts = opened.filter((account) => account !== null);
  for (const account of run.accounts) await warnAboutSpace(run, account);
}

/** Changes which account is active. The old one goes first, as there can only be one. */
export async function setActive(id: string | null, leaving: "full" | "old"): Promise<void> {
  await transaction(async (client) => {
    await query(`update ${DRIVE_ACCOUNTS_TABLE} set status = $2 where status = 'active' and id is distinct from $1`, [id, leaving], client);
    if (id) await query(`update ${DRIVE_ACCOUNTS_TABLE} set status = 'active' where id = $1`, [id], client);
  });
}

/**
 * The account new CVs go to: the active one, or the next with space when it is full or cut off. Null when there is none,
 * and "later" when the active one only didn't answer this time: it keeps its place, and the next run tries it again.
 */
export async function chooseActive(run: DriveRun): Promise<OpenAccount | "later" | null> {
  // One that has room again can be used again.
  for (const account of run.accounts.filter((item) => item.status === "full" && hasSpace(item.used, item.limit))) {
    account.status = "old";
    await query(`update ${DRIVE_ACCOUNTS_TABLE} set status = 'old' where id = $1`, [account.id]);
  }
  const current = run.accounts.find((account) => account.status === "active");
  if (current && hasSpace(current.used, current.limit)) return current;

  if (!current && (await query(`select 1 from ${DRIVE_ACCOUNTS_TABLE} where status = 'active'`)).length) return "later";
  const next = run.accounts.find((account) => account.status === "old" && hasSpace(account.used, account.limit)) ?? null;
  if (!current && !next) return null;
  await setActive(next?.id ?? null, "full");
  if (current) current.status = "full";
  if (!next) return null;
  next.status = "active";
  run.notices.set("switched", { title: "The hiring backup moved to another account", message: `New CVs now go to ${next.email}. The CVs saved before stay where they are.`, everyDays: 0 });
  return next;
}

/** Google said there is no room left, whatever its numbers said before. */
export async function markFull(run: DriveRun, account: OpenAccount): Promise<OpenAccount | "later" | null> {
  account.used = Math.max(account.used, account.limit ?? account.used);
  account.limit ??= account.used;
  await warnAboutSpace(run, account);
  return chooseActive(run);
}
