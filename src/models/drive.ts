import { SPACE_FULL } from "@/config/drive";
import { DEFAULT_TIME_ZONE } from "@/config/time";
import { driveFileUrl, driveFolderUrl } from "@/lib/drive-names";
import { JOB_OPENINGS_TABLE } from "@/models/content";
import { DEPARTMENTS_TABLE, HR_DOCUMENTS_TABLE } from "@/models/hiring";
import { JOB_APPLICATIONS_TABLE } from "@/models/inbox";
import type { DriveAccount, DriveAccountRow, DriveTrace, DriveTraceRow } from "@/types/drive";

export const DRIVE_ACCOUNTS_TABLE = "drive_accounts";
export const DRIVE_FOLDERS_TABLE = "drive_folders";
export const DRIVE_COPIES_TABLE = "drive_copies";
export const DRIVE_DOCUMENTS_TABLE = "drive_documents";
export const DRIVE_FILES_TABLE = "drive_files";
export const DRIVE_RUNS_TABLE = "drive_runs";

/** An account's columns. Postgres sends big numbers as text, so sizes are cast. */
export const ACCOUNT_COLUMNS = `d.id, d.google_id, d.email, d.status, d.token, d.space_limit::float8 as space_limit, d.space_used::float8 as space_used,
  d.space_checked_at, d.warned, d.connected_at`;

/** HR's own folder name on a department or job. Read through the row, so pages work before the column is there. */
export const folderNameSql = (alias: string) => `nullif(to_jsonb(${alias}) ->> 'drive_folder', '')`;

export const appliedOnSql = (alias: string) => `to_char(${alias}.created_at at time zone '${DEFAULT_TIME_ZONE}', 'YYYY-MM-DD')`;

/** Where an application's CV belongs. Use with CV_PLACE_FROM. */
export const CV_PLACE_COLUMNS = `a.id, a.name, a.cv_path, a.cv_filename, a.job_id, j.department_id, ${appliedOnSql("a")} as applied_on`;
export const CV_PLACE_FROM = `${JOB_APPLICATIONS_TABLE} a left join ${JOB_OPENINGS_TABLE} j on j.id = a.job_id left join ${DEPARTMENTS_TABLE} dp on dp.id = j.department_id`;

/** A document's copy with what the document is like now. Nothing of the document when it was deleted. */
export const DOCUMENT_COPY_COLUMNS = "c.id, c.document_id, c.account_id, c.drive_id, c.folder_key, c.file_name, c.source_name, x.folder_id, x.filename, x.visibility = 'admin_only' as admin_only";
export const DOCUMENT_COPY_FROM = `${DRIVE_DOCUMENTS_TABLE} c left join ${HR_DOCUMENTS_TABLE} x on x.id = c.document_id`;

/** Whether the CV of `a` has a copy, or one on its way. With `saved`, only one that is there. */
export const hasCopySql = (saved = false) =>
  `exists (select 1 from ${DRIVE_COPIES_TABLE} c where c.application_id = a.id and c.cv_path = a.cv_path and c.status ${saved ? "= 'saved'" : "<> 'missing'"} and c.remove_asked_at is null)`;

export const percentOf = (used: number | null, limit: number | null): number | null => (limit && used !== null ? Math.min(100, Math.floor((used / limit) * 100)) : null);

/** Whether an account can take new CVs. One without a limit always can. */
export const hasSpace = (used: number | null, limit: number | null): boolean => (percentOf(used, limit) ?? 0) < SPACE_FULL;

export const toDriveAccount = (row: DriveAccountRow): DriveAccount => ({
  id: row.id,
  email: row.email,
  status: row.status,
  connected: row.token !== null,
  spaceLimit: row.space_limit,
  spaceUsed: row.space_used,
  percent: percentOf(row.space_used, row.space_limit),
  copies: row.copies ?? 0,
  folderUrl: row.root_folder ? driveFolderUrl(row.root_folder) : null,
  documentsUrl: row.documents_folder ? driveFolderUrl(row.documents_folder) : null,
});

export const toDriveTrace = (row: DriveTraceRow): DriveTrace => ({
  id: row.id,
  kind: row.kind,
  fileName: row.file_name,
  email: row.email,
  connected: row.connected,
  url: driveFileUrl(row.drive_id),
  problem: row.remove_problem,
});
