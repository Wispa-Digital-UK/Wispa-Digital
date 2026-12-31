import "server-only";
import { query, queryOne, transaction } from "@/lib/db";
import { cleanName, departmentKey, driveFileUrl, driveLayout, folderName, jobKey, sameFolderName } from "@/lib/drive-names";
import { ConflictError, isUndefinedColumn, isUniqueViolation, NotFoundError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { JOB_OPENINGS_TABLE } from "@/models/content";
import { DRIVE_ACCOUNTS_TABLE, DRIVE_COPIES_TABLE, DRIVE_DOCUMENTS_TABLE, DRIVE_RUNS_TABLE, folderNameSql } from "@/models/drive";
import { DEPARTMENTS_TABLE } from "@/models/hiring";
import { logActivity } from "@/services/activity-log";
import { listDriveAccounts } from "@/services/drive-accounts";
import { waitingCount } from "@/services/drive-copies";
import { waitingDocuments } from "@/services/drive-documents";
import { listLeftToRemove, listOwnerless } from "@/services/drive-removal";
import { documentsTableExists, driveReadiness, driveTablesExist } from "@/services/drive-setup";
import { supabaseSpace } from "@/services/hiring-space";
import type { AdminActor } from "@/types/auth";
import type { DriveCopyNote, DriveStatus, FolderKind, FolderNameGroup, LayoutDepartment, LayoutJob } from "@/types/drive";

/* What the admin shows about the backup, and HR's folder names. */

async function documentNumbers(): Promise<DriveStatus["documents"]> {
  if (!(await documentsTableExists())) return null;
  const [copied, waiting] = await Promise.all([
    queryOne<{ total: number }>(`select count(*)::int as total from ${DRIVE_DOCUMENTS_TABLE} where status = 'saved' and document_id is not null and remove_asked_at is null`),
    waitingDocuments(),
  ]);
  return { copied: copied?.total ?? 0, waiting };
}

/** Everything on the settings page. What is about one person's files is for admins only. */
export async function getDriveStatus(actor: AdminActor): Promise<DriveStatus> {
  assertCan(actor, "jobs:edit");
  const isAdmin = actor.role === "admin";
  const [readiness, space] = await Promise.all([driveReadiness(), supabaseSpace()]);
  if (!readiness.ok && readiness.reason === "migration") return { readiness, accounts: [], lastGoodAt: null, lastRun: null, copied: 0, waiting: 0, leftToRemove: [], ownerless: [], documents: null, space };
  const [accounts, run, waiting, leftToRemove, ownerless, documents] = await Promise.all([
    listDriveAccounts(),
    queryOne<{ started_at: Date; status: string; problem: string | null; last_good: Date | null }>(
      `select r.started_at, r.status, r.problem, (select max(finished_at) from ${DRIVE_RUNS_TABLE} where status = 'ok' and kind <> 'removal') as last_good
       from ${DRIVE_RUNS_TABLE} r order by r.started_at desc limit 1`,
    ),
    waitingCount(),
    isAdmin ? listLeftToRemove() : [],
    isAdmin ? listOwnerless() : [],
    documentNumbers(),
  ]);
  return {
    readiness,
    accounts,
    lastGoodAt: run?.last_good ?? null,
    lastRun: run ? { startedAt: run.started_at, running: run.status === "running", problem: run.problem } : null,
    copied: accounts.reduce((total, account) => total + account.copies, 0),
    waiting,
    leftToRemove,
    ownerless,
    documents,
    space,
  };
}

/** The line about the backup on someone's profile. Null while there is no backup at all. */
export async function getCopyNote(actor: AdminActor, applicationId: string): Promise<DriveCopyNote | null> {
  assertCan(actor, "applicants:view");
  if (!(await driveTablesExist())) return null;
  const row = await queryOne<{ on: boolean; saved_at: Date | null; drive_id: string | null; file_name: string | null }>(
    `select exists (select 1 from ${DRIVE_ACCOUNTS_TABLE}) as on, c.saved_at, c.drive_id, c.file_name
     from (select 1) one left join ${DRIVE_COPIES_TABLE} c on c.application_id = $1 and c.status = 'saved' and c.remove_asked_at is null
     order by c.saved_at desc nulls last limit 1`,
    [applicationId],
  );
  return row?.on ? { savedAt: row.saved_at, url: row.drive_id ? driveFileUrl(row.drive_id) : null, fileName: row.file_name } : null;
}

const loadNames = () =>
  Promise.all([
    query<LayoutDepartment & { active: boolean }>(`select d.id, d.name, ${folderNameSql("d")} as folder, d.active from ${DEPARTMENTS_TABLE} d order by d.created_at, d.id`),
    query<LayoutJob>(`select j.id, j.title as name, ${folderNameSql("j")} as folder, j.department_id as "departmentId" from ${JOB_OPENINGS_TABLE} j order by j.created_at, j.id`),
  ]);

/** Departments and their jobs with the name of each one's folder. */
export async function listFolderNames(actor: AdminActor): Promise<FolderNameGroup[]> {
  assertCan(actor, "jobs:edit");
  const [departments, jobs] = await loadNames();
  const layout = driveLayout(departments, jobs, "live");
  return departments
    .map((department) => ({
      ...department,
      shown: layout.nameOf(departmentKey(department.id)),
      jobs: jobs.filter((job) => job.departmentId === department.id).map((job) => ({ ...job, shown: layout.nameOf(jobKey(job.id)) })),
    }))
    .sort((a, b) => a.shown.localeCompare(b.shown));
}

/**
 * Saves HR's own folder name; empty goes back to the department's or job's name. Two departments can't share a folder, and
 * neither can two jobs of one department.
 */
export async function saveFolderName(actor: AdminActor, kind: FolderKind, id: string, typed: string): Promise<string> {
  assertCan(actor, "jobs:edit");
  const wanted = typed.trim() ? cleanName(typed, "") : null;
  if (wanted === "") throw new ConflictError("Use at least one letter or number in the name.", "folder");
  const [departments, jobs] = await loadNames();
  const own = kind === "department" ? departments.find((item) => item.id === id) : jobs.find((item) => item.id === id);
  if (!own) throw new NotFoundError();
  const home = kind === "job" ? jobs.find((item) => item.id === id)?.departmentId : null;
  const others = (kind === "department" ? departments : jobs.filter((item) => item.departmentId === home)).filter((item) => item.id !== id);
  const clash = wanted ? others.find((item) => sameFolderName(folderName(item), wanted)) : undefined;
  if (clash) throw new ConflictError(`“${clash.name}” has this folder name already. Pick another one.`, "folder");
  const table = kind === "department" ? DEPARTMENTS_TABLE : JOB_OPENINGS_TABLE;
  try {
    await transaction(async (client) => {
      await query(`update ${table} set drive_folder = $2 where id = $1`, [id, wanted], client);
      await logActivity(client, actor, { action: "update", entityType: kind === "department" ? "department" : "job_opening", entityId: id, summary: wanted ? `Named the Drive folder of “${own.name}” “${wanted}”` : `The Drive folder of “${own.name}” uses its own name again` });
    });
  } catch (error) {
    if (isUndefinedColumn(error)) throw new ConflictError("Folder names can’t be saved yet: the database update for them hasn’t been run.");
    if (isUniqueViolation(error)) throw new ConflictError("Another department has this folder name already. Pick another one.", "folder");
    throw error;
  }
  return wanted ?? cleanName(own.name);
}
