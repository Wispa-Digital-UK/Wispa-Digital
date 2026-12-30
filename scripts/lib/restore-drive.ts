import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Client } from "pg";
import { atsStages } from "../../src/config/ats";
import { LIST_FILE, NO_DEPARTMENT } from "../../src/config/drive";
import { slugify } from "../../src/lib/utils";
import { readFirstSheet } from "../../src/lib/xlsx-read";

/*
 * Puts the candidates back from nothing but the folders downloaded from Google Drive. Notes, interviews and scores aren't
 * in the candidate list: those are in the weekly export, to read.
 */

export interface RestoreResult {
  people: number;
  cvs: number;
  already: number;
  /** CVs that are on the list but not in the download, by path. */
  missing: string[];
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

type Upload = (path: string, body: Buffer, filename: string) => Promise<void>;

const statusOf = (stage: string) => Object.entries(atsStages).find(([, { label }]) => stage.split(",")[0].trim() === label)?.[0] ?? "new";
const slashes = (path: string) => path.replaceAll("\\", "/").normalize("NFC").toLowerCase();

/** The folder's candidates with the file each CV is in. A folder that was renamed in Drive is found by the file's name. */
export function readBackup(folder: string) {
  const files = readdirSync(folder, { recursive: true, encoding: "utf8" });
  const list = files.find((file) => file.replaceAll("\\", "/").split("/").pop() === LIST_FILE);
  if (!list) throw new Error(`There is no “${LIST_FILE}” in this folder. Download the whole “Wispa Hiring Backup” folder and unpack it first.`);
  const [header = [], ...rows] = readFirstSheet(readFileSync(join(folder, list)));
  const people = rows.map((cells) => Object.fromEntries(header.map((name, index) => [name, cells[index] ?? ""]))).filter((row) => UUID.test(row.Reference ?? ""));
  const find = (row: Record<string, string>): string | null => {
    if (!row.Folder) return null;
    const path = slashes(`${row.Folder.split(" / ").join("/")}/${row["CV file"]}`);
    const exact = files.find((file) => slashes(file) === path || slashes(file).endsWith(`/${path}`));
    if (exact) return exact;
    const named = files.filter((file) => slashes(file).endsWith(`/${slashes(row["CV file"])}`));
    return named.length === 1 ? named[0] : null;
  };
  return people.map((row) => ({ row, file: find(row) }));
}

export async function restoreBackup(folder: string, client: Pick<Client, "query">, upload: Upload): Promise<RestoreResult> {
  const result: RestoreResult = { people: 0, cvs: 0, already: 0, missing: [] };
  const jobs = new Map<string, string>();

  const jobFor = async (title: string, department: string) => {
    const key = `${department}/${title}`;
    const known = jobs.get(key);
    if (known) return known;
    await client.query("insert into departments (name, slug) select $1, $2 where not exists (select 1 from departments where lower(name) = lower($1))", [department, `${slugify(department)}-${randomUUID().slice(0, 8)}`]);
    const found = await client.query("select j.id from job_openings j join departments d on d.id = j.department_id where j.title = $1 and lower(d.name) = lower($2) limit 1", [title, department]);
    const made =
      found.rows[0] ??
      (
        await client.query(
          `insert into job_openings (slug, title, department_id, location, employment_type, work_mode, summary, status)
           select $1, $2, id, 'Not known', 'full-time', 'on-site', 'Restored from the Google Drive backup.', 'closed' from departments where lower(name) = lower($3) returning id`,
          [`restored-${slugify(title)}-${randomUUID().slice(0, 8)}`, title, department],
        )
      ).rows[0];
    jobs.set(key, made.id);
    return made.id as string;
  };

  for (const { row, file } of readBackup(folder)) {
    if ((await client.query("select 1 from job_applications where id = $1", [row.Reference])).rows.length) {
      result.already += 1;
      continue;
    }
    // Someone who applied without picking a job has no department either.
    const job = row.Department && row.Department !== NO_DEPARTMENT ? await jobFor(row.Job, row.Department) : null;
    const path = file ? `cv/${randomUUID()}/${slugify(row.Name) || "cv"}${/\.[a-z]+$/i.exec(file)?.[0] ?? ""}` : null;
    if (file && path) {
      await upload(path, readFileSync(join(folder, file)), file);
      result.cvs += 1;
    } else if (row.Folder) {
      result.missing.push(`${row.Folder} / ${row["CV file"]}`);
    }
    await client.query(
      `insert into job_applications (id, job_id, job_title, name, email, phone, status, cv_path, cv_filename, created_at, archived_at)
       values ($1, $2, $3, $4, $5, nullif($6, ''), $7, $8, $9, $10::date + interval '12 hours', case when $11 then now() end)`,
      [row.Reference, job, row.Job, row.Name, row.Email, row.Phone, statusOf(row.Stage), path, path ? row["CV file"] : null, row.Applied, row.Stage.includes("archived")],
    );
    result.people += 1;
  }
  return result;
}
