import "server-only";
import { STALE_DAYS } from "@/config/drive";
import { getPool, query, queryOne } from "@/lib/db";
import { BackupStop, hasFault, plainProblem } from "@/lib/drive-error";
import { hiringPaths } from "@/lib/hiring-links";
import { wait } from "@/lib/wait";
import { DRIVE_ACCOUNTS_TABLE, DRIVE_RUNS_TABLE } from "@/models/drive";
import { ADMINS_TABLE } from "@/models/system";
import { openAccounts } from "@/services/drive-accounts";
import { copyWaiting, cvSource, reportSkipped, settleUploads, waitingCount } from "@/services/drive-copies";
import { documentsOutOfPlace, documentSource, dropOldVersions, placeDocuments, waitingDocuments } from "@/services/drive-documents";
import { saveCandidateList, weeklyExport } from "@/services/drive-files";
import { checkAccount, foldersOutOfDate, loadLayout, syncFolders } from "@/services/drive-folders";
import { finishRemovals, hasRemovals, hasUntriedRemovals } from "@/services/drive-removal";
import { documentsTableExists, driveReadiness } from "@/services/drive-setup";
import { warnAboutSupabase } from "@/services/hiring-space";
import { notify } from "@/services/notifications";
import type { DriveNotice, DriveRun, DriveRunKind, DriveRunResult } from "@/types/drive";

/*
 * The backup itself. One run at a time: it signs in to the accounts, sets right what changed, copies the CVs and
 * HR documents that are waiting and brings the Excel files up to date. It stops in good time and the next run carries on. Nothing here is ever
 * called while someone applies or a page loads, so Google being down can't slow the portal.
 */

/** Longer than a run can last, so only one that crashed is ever closed for it. */
const LEASE = "interval '6 minutes'";
/** Time kept back for the Excel files after copying. */
const TAIL_MS = 25_000;
const KEEP_RUNS_DAYS = 90;

export const DRIVE_SECTION = `${hiringPaths.settings}#drive-backup`;

const off = (problem: string | null = null): DriveRunResult => ({ state: "off", ok: false, copied: 0, waiting: 0, more: false, problem });

/** Tells the admins, leaving out what they heard about recently. Returns what was told, with the day, to remember it by. */
async function tellAdmins(notices: Map<string, DriveNotice>): Promise<string[]> {
  if (!notices.size) return [];
  const [heard, admins] = await Promise.all([
    query<{ key: string; days: number }>(
      `select split_part(t, '@', 1) as key, min(current_date - split_part(t, '@', 2)::date)::int as days from ${DRIVE_RUNS_TABLE}, unnest(told) t group by 1`,
    ),
    query<{ user_id: string }>(`select user_id from ${ADMINS_TABLE} where status = 'active' and role = 'admin'`),
  ]);
  const today = (await queryOne<{ day: string }>("select current_date::text as day"))?.day;
  const news = [...notices].filter(([key, notice]) => !heard.some((item) => item.key === key && item.days < notice.everyDays));
  for (const [, notice] of news) {
    await notify(getPool(), { userIds: admins.map((row) => row.user_id) }, { type: "system", title: notice.title, message: notice.message, link: DRIVE_SECTION });
  }
  return news.map(([key]) => `${key}@${today}`);
}

async function start(kind: DriveRunKind, userId: string | null): Promise<string | null> {
  await query(`update ${DRIVE_RUNS_TABLE} set status = 'failed', more = true, finished_at = now(), problem = 'The last backup stopped halfway. The next one carries on.' where status = 'running' and started_at < now() - ${LEASE}`);
  const row = await queryOne<{ id: string }>(`insert into ${DRIVE_RUNS_TABLE} (kind, started_by) values ($1, $2) on conflict (status) where status = 'running' do nothing returning id`, [kind, userId]);
  return row?.id ?? null;
}

/** The steps, in order. Removals come before copying: someone who asked to be removed shouldn't wait for it. */
async function work(run: DriveRun): Promise<void> {
  const full = run.kind === "daily" || run.kind === "manual";
  await openAccounts(run);
  if (!run.accounts.length) throw new BackupStop("No Google account could be opened, so nothing was backed up.");
  if (full) for (const account of run.accounts) await checkAccount(run, account);
  await syncFolders(run);
  await settleUploads(run);
  await finishRemovals(run);
  if (run.kind !== "removal") {
    // First, as one of them may have become admin-only.
    if (run.documents.on) await placeDocuments(run);
    await copyWaiting(run, cvSource(run), () => finishRemovals(run));
    if (run.documents.on) {
      await copyWaiting(run, documentSource(run), () => finishRemovals(run));
      await dropOldVersions();
    }
  }
  reportSkipped(run);
  if (full || run.copied) await saveCandidateList(run);
  if (full) await weeklyExport(run);
  await finishRemovals(run);
}

export async function runDriveBackup(kind: DriveRunKind, budgetMs: number, userId: string | null = null): Promise<DriveRunResult> {
  const readiness = await driveReadiness();
  if (!readiness.ok && (readiness.reason === "migration" || readiness.reason === "place")) return off(readiness.message);
  if (!(await queryOne(`select 1 from ${DRIVE_ACCOUNTS_TABLE} limit 1`))) return off();
  const id = await start(kind, userId);
  if (!id) return { ...off(), state: "busy" };

  const run: DriveRun = {
    id,
    kind,
    place: readiness.ok ? readiness.place : "live",
    deadline: Date.now() + budgetMs - TAIL_MS,
    accounts: [],
    layout: { has: () => false, nameOf: () => "", parentOf: () => null, pathOf: () => [], documentFolders: [], isPrivate: () => true },
    copied: 0,
    more: false,
    problems: new Set(),
    failed: false,
    notices: new Map(),
    skipped: new Set(),
    documents: { on: await documentsTableExists(), copied: 0, skipped: new Set() },
  };
  try {
    if (!readiness.ok) throw new BackupStop(readiness.message);
    run.layout = await loadLayout(readiness.place);
    await work(run);
  } catch (error) {
    // The reason only: a message from the database can have someone's details in it.
    console.error("[drive] the backup stopped", { kind, name: error instanceof Error ? error.name : "unknown", reason: (error as { reason?: string; code?: string }).reason ?? (error as { code?: string }).code });
    run.failed = true;
    run.problems.add(plainProblem(error));
    // Nothing is wrong with the account, so it is worth trying again soon.
    if (hasFault(error, "busy")) run.more = true;
  }

  const waiting = (await waitingCount()) + (run.documents.on ? await waitingDocuments() : 0);
  const copied = run.copied + run.documents.copied;
  if (run.failed) run.notices.set("failed", { title: "The hiring backup didn’t work", message: `${[...run.problems].join(" ")} Nothing is lost: it is tried again by itself.`, everyDays: 1 });
  if (kind === "daily") await warnAboutSupabase(run.notices);
  const problem = run.problems.size ? [...run.problems].join(" ") : null;
  const told = await tellAdmins(run.notices);
  await query(`update ${DRIVE_RUNS_TABLE} set status = $2, copied = $3, waiting = $4, more = $5, problem = $6, told = $7, finished_at = now() where id = $1`, [id, run.failed ? "failed" : "ok", copied, waiting, run.more, problem, told]);
  await query(`delete from ${DRIVE_RUNS_TABLE} where started_at < now() - interval '${KEEP_RUNS_DAYS} days'`);
  return { state: "done", ok: !run.failed, copied, waiting, more: run.more, problem };
}

/** Says so when no backup has worked for two days, even if none has started. */
async function warnWhenStale(): Promise<void> {
  const row = await queryOne<{ stale: boolean; last_run: string | null }>(
    `select coalesce((select max(finished_at) from ${DRIVE_RUNS_TABLE} where status = 'ok' and kind <> 'removal'), (select min(connected_at) from ${DRIVE_ACCOUNTS_TABLE})) < now() - interval '${STALE_DAYS} days' as stale,
       (select id from ${DRIVE_RUNS_TABLE} where status <> 'running' order by started_at desc limit 1) as last_run`,
  );
  if (!row?.stale) return;
  const told = await tellAdmins(new Map([["stale", { title: `No hiring backup has worked for ${STALE_DAYS} days`, message: "New CVs and documents are safe in the portal, but they have no second copy yet. Open Hiring settings to see why.", everyDays: STALE_DAYS }]]));
  if (!told.length) return;
  if (row.last_run) await query(`update ${DRIVE_RUNS_TABLE} set told = told || $2::text[] where id = $1`, [row.last_run, told]);
  else await query(`insert into ${DRIVE_RUNS_TABLE} (kind, status, finished_at, problem, told) values ('daily', 'failed', now(), 'No backup has run yet.', $1)`, [told]);
}

/** Between the daily runs: carries on one that stopped for time, and does what can't wait for tomorrow. */
export async function continueDriveBackup(budgetMs: number): Promise<DriveRunResult> {
  const readiness = await driveReadiness();
  if (!readiness.ok && (readiness.reason === "migration" || readiness.reason === "place")) return off();
  const state = await queryOne<{ connected: boolean; more: boolean }>(
    `select exists (select 1 from ${DRIVE_ACCOUNTS_TABLE} where token is not null) as connected,
       coalesce((select r.more or r.status = 'running' from ${DRIVE_RUNS_TABLE} r order by r.started_at desc limit 1), false) as more`,
  );
  await warnWhenStale();
  if (!readiness.ok || !state?.connected) return off();
  const layout = await loadLayout(readiness.place);
  const due = state.more || (await hasUntriedRemovals()) || (await foldersOutOfDate(layout)) || ((await documentsTableExists()) && (await documentsOutOfPlace(layout)));
  if (!due) return off();
  return runDriveBackup("more", budgetMs);
}

/** Right after someone was removed. When a backup is running it takes the removal along, so this waits for that a little. */
export async function removeFromDriveNow(userId: string): Promise<{ done: boolean }> {
  try {
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const result = await runDriveBackup("removal", 120_000, userId);
      if (result.state !== "busy") break;
      await wait(3000);
      if (!(await hasRemovals())) break;
    }
    return { done: !(await hasRemovals()) };
  } catch (error) {
    console.error("[drive] a removal couldn't be finished right away", { name: error instanceof Error ? error.name : "unknown" });
    return { done: false };
  }
}
