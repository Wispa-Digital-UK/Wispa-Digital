import "server-only";
import { cacheTag } from "next/cache";
import { ADMIN_PAGE_SIZE } from "@/config/admin-nav";
import { query, queryOne, transaction } from "@/lib/db";
import { NotFoundError, rethrowUnique } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { cacheTags } from "@/lib/revalidate";
import { privateBucket, removeObjects, signedDownloadUrl } from "@/lib/storage";
import type { JobOpeningInput } from "@/lib/validations/content";
import { JOB_OPENINGS_TABLE, toJobOpening, type JobOpening, type JobOpeningRow } from "@/models/content";
import {
  JOB_APPLICATIONS_TABLE,
  toApplication,
  type Application,
  type ApplicationRow,
  type ApplicationStatus,
} from "@/models/inbox";
import { USERS_TABLE } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import { deleteItem, jsonb, moveItem, nextSortOrder, setFlag } from "@/services/shared";
import type { AdminActor } from "@/types/auth";
import type { Paginated } from "@/types/content";

const ENTITY = "job_opening";
const SLUG_TAKEN = "Another job opening already uses this slug.";

// --- Public (cached) -----------------------------------------------------------

/** Open roles whose closing date hasn't passed. */
export async function listOpenJobs(): Promise<JobOpening[]> {
  "use cache";
  cacheTag(cacheTags.jobs);
  const rows = await query<JobOpeningRow>(
    `select *, closes_at::text as closes_at from ${JOB_OPENINGS_TABLE}
     where is_open and (closes_at is null or closes_at >= current_date)
     order by sort_order, title`,
  );
  return rows.map(toJobOpening);
}

export async function getOpenJob(slug: string): Promise<JobOpening | null> {
  "use cache";
  cacheTag(cacheTags.jobs, cacheTags.item("jobs", slug));
  const row = await queryOne<JobOpeningRow>(
    `select *, closes_at::text as closes_at from ${JOB_OPENINGS_TABLE}
     where slug = $1 and is_open and (closes_at is null or closes_at >= current_date)`,
    [slug],
  );
  return row ? toJobOpening(row) : null;
}

// --- Admin: openings -------------------------------------------------------------

export async function listJobs(_actor: AdminActor): Promise<JobOpening[]> {
  const rows = await query<JobOpeningRow>(
    `select j.*, j.closes_at::text as closes_at,
       (select count(*)::int from ${JOB_APPLICATIONS_TABLE} a where a.job_id = j.id) as application_count
     from ${JOB_OPENINGS_TABLE} j order by j.sort_order, j.title`,
  );
  return rows.map(toJobOpening);
}

export async function listJobOptions(_actor: AdminActor): Promise<Array<{ id: string; label: string }>> {
  const rows = await query<{ id: string; title: string }>(`select id, title from ${JOB_OPENINGS_TABLE} order by title`);
  return rows.map((row) => ({ id: row.id, label: row.title }));
}

export async function getJob(_actor: AdminActor, id: string): Promise<JobOpening | null> {
  const row = await queryOne<JobOpeningRow>(`select *, closes_at::text as closes_at from ${JOB_OPENINGS_TABLE} where id = $1`, [id]);
  return row ? toJobOpening(row) : null;
}

const values = (input: JobOpeningInput) => [
  input.slug,
  input.title,
  input.department,
  input.location,
  input.employmentType,
  input.workMode,
  input.salaryRange,
  input.summary,
  jsonb(input.body),
  input.closesAt,
  input.isOpen,
];

export async function createJob(actor: AdminActor, input: JobOpeningInput): Promise<JobOpening> {
  assertCan(actor, "content:write");
  try {
    return await transaction(async (client) => {
      const sortOrder = await nextSortOrder(client, JOB_OPENINGS_TABLE);
      const row = await queryOne<JobOpeningRow>(
        `insert into ${JOB_OPENINGS_TABLE}
           (slug, title, department, location, employment_type, work_mode, salary_range, summary, body, closes_at, is_open, sort_order)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         returning *, closes_at::text as closes_at`,
        [...values(input), sortOrder],
        client,
      );
      if (!row) throw new Error("Insert returned no row");
      await logActivity(client, actor, { action: "create", entityType: ENTITY, entityId: row.id, summary: `Created job opening “${row.title}”` });
      return toJobOpening(row);
    });
  } catch (error) {
    rethrowUnique(error, "slug", SLUG_TAKEN);
  }
}

export async function updateJob(
  actor: AdminActor,
  id: string,
  input: JobOpeningInput,
): Promise<{ job: JobOpening; previousSlug: string }> {
  assertCan(actor, "content:write");
  try {
    return await transaction(async (client) => {
      const previous = await queryOne<{ slug: string }>(`select slug from ${JOB_OPENINGS_TABLE} where id = $1 for update`, [id], client);
      if (!previous) throw new NotFoundError();
      const row = await queryOne<JobOpeningRow>(
        `update ${JOB_OPENINGS_TABLE} set
           slug = $1, title = $2, department = $3, location = $4, employment_type = $5, work_mode = $6,
           salary_range = $7, summary = $8, body = $9, closes_at = $10, is_open = $11
         where id = $12 returning *, closes_at::text as closes_at`,
        [...values(input), id],
        client,
      );
      if (!row) throw new NotFoundError();
      await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: id, summary: `Updated job opening “${row.title}”` });
      return { job: toJobOpening(row), previousSlug: previous.slug };
    });
  } catch (error) {
    rethrowUnique(error, "slug", SLUG_TAKEN);
  }
}

const tableOptions = { table: JOB_OPENINGS_TABLE, entityType: ENTITY, labelColumn: "title" } as const;

/** Applications keep their job title snapshot when an opening is deleted. */
export const deleteJob = (actor: AdminActor, id: string) => deleteItem(actor, id, { ...tableOptions, hasSlug: true });
export const moveJob = (actor: AdminActor, id: string, direction: "up" | "down") => moveItem(actor, id, direction, tableOptions);
export const setJobOpen = (actor: AdminActor, id: string, value: boolean) => setFlag(actor, id, value, { ...tableOptions, column: "is_open" });

// --- Admin: applications inbox ----------------------------------------------------

const selectApplication = `
  select a.*, u.name as reviewed_by_name
  from ${JOB_APPLICATIONS_TABLE} a
  left join ${USERS_TABLE} u on u.id = a.reviewed_by`;

export async function listApplications(
  actor: AdminActor,
  options: { page: number; status?: ApplicationStatus; jobId?: string },
): Promise<Paginated<Application>> {
  assertCan(actor, "inbox:manage");
  const filters: string[] = [];
  const params: unknown[] = [];
  if (options.status) {
    params.push(options.status);
    filters.push(`a.status = $${params.length}`);
  }
  if (options.jobId) {
    params.push(options.jobId);
    filters.push(`a.job_id = $${params.length}`);
  }
  const where = filters.length ? `where ${filters.join(" and ")}` : "";
  const offset = (options.page - 1) * ADMIN_PAGE_SIZE;
  const [rows, count] = await Promise.all([
    query<ApplicationRow>(`${selectApplication} ${where} order by a.created_at desc limit ${ADMIN_PAGE_SIZE} offset ${offset}`, params),
    queryOne<{ total: number }>(`select count(*)::int as total from ${JOB_APPLICATIONS_TABLE} a ${where}`, params),
  ]);
  return { items: rows.map(toApplication), total: count?.total ?? 0, page: options.page, pageSize: ADMIN_PAGE_SIZE };
}

export async function getApplication(actor: AdminActor, id: string): Promise<Application | null> {
  assertCan(actor, "inbox:manage");
  const row = await queryOne<ApplicationRow>(`${selectApplication} where a.id = $1`, [id]);
  return row ? toApplication(row) : null;
}

export async function setApplicationStatus(actor: AdminActor, id: string, status: ApplicationStatus): Promise<void> {
  assertCan(actor, "inbox:manage");
  await transaction(async (client) => {
    const row = await queryOne<{ name: string; job_title: string }>(
      `update ${JOB_APPLICATIONS_TABLE}
       set status = $2, reviewed_by = case when $2 = 'reviewed' then $3::uuid end,
           reviewed_at = case when $2 = 'reviewed' then now() end
       where id = $1 returning name, job_title`,
      [id, status, actor.userId],
      client,
    );
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, {
      action: "status",
      entityType: "job_application",
      entityId: id,
      summary: `Marked application from ${row.name} (${row.job_title}) as ${status}`,
    });
  });
}

/** Signed, 10-minute download link for the applicant's CV. */
export async function getApplicationCvUrl(actor: AdminActor, application: Application): Promise<string | null> {
  assertCan(actor, "inbox:manage");
  if (!application.cvPath) return null;
  return signedDownloadUrl(privateBucket(), application.cvPath, application.cvFilename ?? "cv");
}

export async function deleteApplication(actor: AdminActor, id: string): Promise<void> {
  assertCan(actor, "inbox:manage");
  const cvPath = await transaction(async (client) => {
    const row = await queryOne<{ name: string; job_title: string; cv_path: string | null }>(
      `delete from ${JOB_APPLICATIONS_TABLE} where id = $1 returning name, job_title, cv_path`,
      [id],
      client,
    );
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, {
      action: "delete",
      entityType: "job_application",
      entityId: id,
      summary: `Deleted application from ${row.name} (${row.job_title})`,
    });
    return row.cv_path;
  });
  if (cvPath) await removeObjects(privateBucket(), [cvPath]).catch((error) => console.error("[careers] CV cleanup failed", error));
}
