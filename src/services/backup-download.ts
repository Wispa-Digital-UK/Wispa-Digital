import "server-only";
import { Zip, ZipDeflate, ZipPassThrough } from "fflate";
import { LIST_FILE, ZIP_LIMIT } from "@/config/drive";
import { candidateSheet } from "@/lib/backup-sheets";
import { getPool, query } from "@/lib/db";
import { cvFileName, driveLayout, yearKey } from "@/lib/drive-names";
import { PermissionError } from "@/lib/errors";
import { downloadObject, privateBucket } from "@/lib/storage";
import { plural } from "@/lib/text";
import { workbook } from "@/lib/xlsx";
import { JOB_OPENINGS_TABLE } from "@/models/content";
import { CV_PLACE_COLUMNS, CV_PLACE_FROM, DRIVE_COPIES_TABLE, folderNameSql } from "@/models/drive";
import { DEPARTMENTS_TABLE } from "@/models/hiring";
import { logActivity } from "@/services/activity-log";
import { candidateList } from "@/services/backup-tables";
import { driveTablesExist } from "@/services/drive-setup";
import { storedSizes } from "@/services/hiring-space";
import type { AdminActor } from "@/types/auth";
import type { BackupFilter, BackupPart, CvPlaceRow, DriveLayout, LayoutDepartment, LayoutJob, NamedCv } from "@/types/drive";

/*
 * “Download backup”: the CVs and the candidate list as one ZIP, with the folders Drive has. It is made from Supabase, so it
 * works without Google. Files go into it one at a time as it downloads, so it never has to fit in memory.
 */

const NONE = "none";

const onlyAdmin = (actor: AdminActor) => {
  if (actor.role !== "admin") throw new PermissionError("Only an admin can download the backup.");
};

/** Every CV with its folder and name: the name its copy has in Drive, or the one it would get. */
async function placeCvs(): Promise<{ cvs: NamedCv[]; layout: DriveLayout; departments: LayoutDepartment[]; tables: boolean }> {
  const [departments, jobs, rows, tables] = await Promise.all([
    query<LayoutDepartment>(`select d.id, d.name, ${folderNameSql("d")} as folder from ${DEPARTMENTS_TABLE} d order by d.created_at, d.id`),
    query<LayoutJob>(`select j.id, j.title as name, ${folderNameSql("j")} as folder, j.department_id as "departmentId" from ${JOB_OPENINGS_TABLE} j order by j.created_at, j.id`),
    query<CvPlaceRow>(`select ${CV_PLACE_COLUMNS} from ${CV_PLACE_FROM} where a.cv_path is not null order by a.created_at, a.id`),
    driveTablesExist(),
  ]);
  const copies = tables
    ? await query<{ application_id: string; cv_path: string; file_name: string }>(`select application_id, cv_path, file_name from ${DRIVE_COPIES_TABLE} where status = 'saved' and application_id is not null and remove_asked_at is null order by saved_at`)
    : [];
  const names = new Map(copies.map((copy) => [`${copy.application_id} ${copy.cv_path}`, copy.file_name]));
  const taken = new Map<string, Set<string>>();
  const keyOf = (row: CvPlaceRow) => yearKey(row.job_id, row.applied_on.slice(0, 4));
  const used = (key: string) => taken.get(key) ?? taken.set(key, new Set()).get(key)!;
  const chosen = new Map<string, string>();
  // Names from Drive first. Two accounts can each have the same one, and then the second gets a new name here.
  for (const row of rows) {
    const name = names.get(`${row.id} ${row.cv_path}`);
    if (!name || used(keyOf(row)).has(name.toLowerCase())) continue;
    used(keyOf(row)).add(name.toLowerCase());
    chosen.set(row.id, name);
  }
  return { cvs: rows.map((row) => ({ ...row, folderKey: keyOf(row), fileName: chosen.get(row.id) ?? cvFileName(row, used(keyOf(row))) })), layout: driveLayout(departments, jobs, "live"), departments, tables };
}

const yearOf = (cv: CvPlaceRow) => Number(cv.applied_on.slice(0, 4));
const inPart = (cv: CvPlaceRow, { department, year }: BackupFilter) => (!department || (cv.department_id ?? NONE) === department) && (!year || yearOf(cv) === year);

/** The downloads to offer: one for everything, or one for each department or year when that would be too large. */
export async function listBackupParts(actor: AdminActor): Promise<BackupPart[]> {
  onlyAdmin(actor);
  const { cvs, departments } = await placeCvs();
  const sizes = await storedSizes(cvs.map((cv) => cv.cv_path));
  const part = (department: string | null, year: number | null, label: string): BackupPart => {
    const files = cvs.filter((cv) => inPart(cv, { department: department ?? undefined, year: year ?? undefined }));
    return { department, year, label, files: files.length, bytes: files.reduce((total, cv) => total + (sizes.get(cv.cv_path) ?? 0), 0) };
  };
  const fits = (item: BackupPart) => item.bytes <= ZIP_LIMIT.bytes && item.files <= ZIP_LIMIT.files;
  const all = part(null, null, "Everything");
  if (fits(all)) return [all];
  return [...departments, { id: NONE, name: "No department" }].flatMap((department) => {
    const whole = part(department.id, null, department.name);
    if (!whole.files) return [];
    if (fits(whole)) return [whole];
    const years = [...new Set(cvs.filter((cv) => inPart(cv, { department: department.id })).map(yearOf))].sort((a, b) => b - a);
    return years.map((year) => part(department.id, year, `${department.name}, ${year}`));
  });
}

/** The ZIP, as it is made. Who downloaded it is logged before the first byte leaves. */
export async function streamBackup(actor: AdminActor, filter: BackupFilter): Promise<ReadableStream<Uint8Array>> {
  onlyAdmin(actor);
  const { cvs, layout, tables } = await placeCvs();
  const chosen = cvs.filter((cv) => inPart(cv, filter));
  const list = await candidateList(tables);
  // The names in this ZIP, as someone without a copy in Drive has none yet.
  const names = new Map(chosen.map((cv) => [cv.id, cv]));
  const rows = list.map((row) => ({ ...row, file_name: names.get(row.id)?.fileName ?? row.file_name, folder_key: names.get(row.id)?.folderKey ?? row.folder_key }));
  await logActivity(getPool(), actor, { action: "download", entityType: "drive_backup", summary: `Downloaded the hiring backup (${plural(chosen.length, "CV")})`, metadata: { department: filter.department ?? null, year: filter.year ?? null } });

  let next = 0;
  const missing: string[] = [];
  let zip: Zip;
  const add = (name: string, body: Uint8Array, squeeze = false) => {
    const file = squeeze ? new ZipDeflate(name, { level: 6 }) : new ZipPassThrough(name);
    zip.add(file);
    file.push(body, true);
  };
  return new ReadableStream<Uint8Array>({
    start(controller) {
      zip = new Zip((error, chunk, final) => {
        if (error) return controller.error(error);
        controller.enqueue(chunk);
        if (final) controller.close();
      });
      add(LIST_FILE, workbook([candidateSheet(rows, layout)]));
    },
    // Asked for each time the last piece has gone out, so a slow connection never piles files up.
    async pull() {
      while (next < chosen.length) {
        const cv = chosen[next];
        next += 1;
        const path = [...layout.pathOf(cv.folderKey).slice(1), cv.fileName].join("/");
        const body = await downloadObject(privateBucket(), cv.cv_path).catch(() => null);
        if (body) return add(path, body);
        console.error("[backup] a CV couldn't be read for the download", { application: cv.id });
        missing.push(path);
      }
      if (missing.length) add("Not included.txt", new TextEncoder().encode(["These files couldn’t be opened from storage, so they aren’t in this download:", "", ...missing].join("\r\n")), true);
      zip.end();
    },
    cancel() {
      zip.terminate();
    },
  });
}
