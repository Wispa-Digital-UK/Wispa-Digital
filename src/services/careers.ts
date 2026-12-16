import "server-only";
import { randomUUID } from "node:crypto";
import { cacheLife, cacheTag } from "next/cache";
import { ADMIN_PAGE_SIZE } from "@/config/admin-nav";
import { query, queryOne, transaction } from "@/lib/db";
import { GENERAL_APPLICATION } from "@/config/options";
import { ConflictError, NotFoundError, rethrowUnique } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { cacheTags } from "@/lib/revalidate";
import { createSignedUpload, objectExists, privateBucket, removeObjects, signedDownloadUrl } from "@/lib/storage";
import { JOB_OPENINGS_TABLE, toJobOpening } from "@/models/content";
import { APPLICATION_NOTES_TABLE, JOB_APPLICATIONS_TABLE, toApplication, toRecordNote } from "@/models/inbox";
import { USERS_TABLE } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import { notify } from "@/services/notifications";
import { deleteItem, jsonb, moveItem, nextSortOrder, setFlag } from "@/services/shared";
import type { AdminActor } from "@/types/auth";
import type { Paginated } from "@/types/content";
import type { CountRow, SlugRow } from "@/types/db";
import type { JobOpening, JobOpeningRow } from "@/types/models/content";
import { APPLICATION_STATUSES, type Application, type ApplicationRow, type ApplicationStatus, type RecordNote, type RecordNoteRow } from "@/types/models/inbox";
import type { ApplicationCounts, ApplicationQuery, EnquirySender, EntityOption, NewApplication, SavedJob, SignedUpload } from "@/types/services";
import type { JobOpeningInput } from "@/types/validations";

const ENTITY = "job_opening";
const SLUG_TAKEN = "Another job opening already uses this slug.";

// --- Public (cached) -----------------------------------------------------------

/** Open roles whose closing date hasn't passed. Cached until a job is saved, and refreshed daily so closed roles drop off. */
export async function listOpenJobs(): Promise<JobOpening[]> {
  "use cache";
  cacheTag(cacheTags.jobs);
  try {
    const rows = await query<JobOpeningRow>(
      `select *, closes_at::text as closes_at from ${JOB_OPENINGS_TABLE}
       where is_open and (closes_at is null or closes_at >= current_date)
       order by sort_order, title`,
    );
    cacheLife("days");
    return rows.map(toJobOpening);
  } catch (error) {
    // The Careers pages still render (with the general application) if the database is unreachable.
    console.error("[careers] could not load open roles", error);
    cacheLife("default");
    return [];
  }
}

export async function getOpenJob(slug: string): Promise<JobOpening | null> {
  "use cache";
  cacheTag(cacheTags.jobs, cacheTags.item("jobs", slug));
  cacheLife("days");
  const row = await queryOne<JobOpeningRow>(
    `select *, closes_at::text as closes_at from ${JOB_OPENINGS_TABLE}
     where slug = $1 and is_open and (closes_at is null or closes_at >= current_date)`,
    [slug],
  );
  return row ? toJobOpening(row) : null;
}

// --- Public: applications --------------------------------------------------------

/** Applications one visitor can send in an hour. */
const APPLICATIONS_PER_HOUR = 5;

/** A one-time upload URL for a CV in the private bucket, under a fresh folder so names never clash. */
export async function createCvUpload(filename: string): Promise<SignedUpload> {
  const safeName = filename.replace(/[^\w.-]+/g, "-").replace(/^-+|-+$/g, "").slice(-120) || "cv";
  return createSignedUpload(privateBucket(), `cv/${randomUUID()}/${safeName}`);
}

/** Saves an application from the Careers page; it shows as New on the Applicants board. */
export async function createApplication(input: NewApplication, sender: EnquirySender): Promise<void> {
  const recent = await queryOne<CountRow>(
    `select count(*)::int as total from ${JOB_APPLICATIONS_TABLE} where ip_hash = $1 and created_at > now() - interval '1 hour'`,
    [sender.ipHash],
  );
  if ((recent?.total ?? 0) >= APPLICATIONS_PER_HOUR) {
    throw new ConflictError("You've sent several applications already. Please try again in an hour.");
  }

  let jobTitle = GENERAL_APPLICATION;
  if (input.jobId) {
    const job = await queryOne<{ title: string }>(
      `select title from ${JOB_OPENINGS_TABLE} where id = $1 and is_open and (closes_at is null or closes_at >= current_date)`,
      [input.jobId],
    );
    if (!job) throw new ConflictError("This role is no longer open. Pick another, or send a general application.", "jobId");
    jobTitle = job.title;
  }

  if (!(await objectExists(privateBucket(), input.cvPath))) {
    throw new ConflictError("Your CV didn't finish uploading. Please attach it again.", "cv");
  }

  await transaction(async (client) => {
    const row = await queryOne<{ id: string }>(
      `insert into ${JOB_APPLICATIONS_TABLE}
         (job_id, job_title, name, email, phone, portfolio_url, cover_letter, cv_path, cv_filename, ip_hash)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) returning id`,
      [input.jobId, jobTitle, input.name, input.email.toLowerCase(), input.phone, input.portfolioUrl, input.coverLetter, input.cvPath, input.cvFilename, sender.ipHash],
      client,
    );
    if (!row) throw new Error("Insert returned no row");
    await notify(
      client,
      { permission: "careers:view" },
      { type: "application", title: `${input.name} applied`, message: jobTitle, link: `/admin/applications?open=${row.id}` },
    );
  });
}

// --- Admin: openings -------------------------------------------------------------

export async function listJobs(actor: AdminActor): Promise<JobOpening[]> {
  assertCan(actor, "careers:view");
  const rows = await query<JobOpeningRow>(
    `select j.*, j.closes_at::text as closes_at,
       (select count(*)::int from ${JOB_APPLICATIONS_TABLE} a where a.job_id = j.id) as application_count
     from ${JOB_OPENINGS_TABLE} j order by j.sort_order, j.title`,
  );
  return rows.map(toJobOpening);
}

export async function listJobOptions(actor: AdminActor): Promise<EntityOption[]> {
  assertCan(actor, "careers:view");
  const rows = await query<{ id: string; title: string }>(`select id, title from ${JOB_OPENINGS_TABLE} order by title`);
  return rows.map((row) => ({ id: row.id, label: row.title }));
}

export async function getJob(actor: AdminActor, id: string): Promise<JobOpening | null> {
  assertCan(actor, "careers:view");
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
  input.requirements,
  input.responsibilities,
  input.niceToHave,
  input.benefits,
];

export async function createJob(actor: AdminActor, input: JobOpeningInput): Promise<JobOpening> {
  assertCan(actor, "careers:create");
  try {
    return await transaction(async (client) => {
      const sortOrder = await nextSortOrder(client, JOB_OPENINGS_TABLE);
      const row = await queryOne<JobOpeningRow>(
        `insert into ${JOB_OPENINGS_TABLE}
           (slug, title, department, location, employment_type, work_mode, salary_range, summary, body, closes_at, is_open,
            requirements, responsibilities, nice_to_have, benefits, sort_order)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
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
): Promise<SavedJob> {
  assertCan(actor, "careers:edit");
  try {
    return await transaction(async (client) => {
      const previous = await queryOne<SlugRow>(`select slug from ${JOB_OPENINGS_TABLE} where id = $1 for update`, [id], client);
      if (!previous) throw new NotFoundError();
      const row = await queryOne<JobOpeningRow>(
        `update ${JOB_OPENINGS_TABLE} set
           slug = $1, title = $2, department = $3, location = $4, employment_type = $5, work_mode = $6,
           salary_range = $7, summary = $8, body = $9, closes_at = $10, is_open = $11, requirements = $12,
           responsibilities = $13, nice_to_have = $14, benefits = $15
         where id = $16 returning *, closes_at::text as closes_at`,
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

const tableOptions = { table: JOB_OPENINGS_TABLE, entityType: ENTITY, labelColumn: "title", module: "careers" } as const;

/** Applications keep their job title snapshot when an opening is deleted. */
export const deleteJob = (actor: AdminActor, id: string) => deleteItem(actor, id, { ...tableOptions, hasSlug: true });
export const moveJob = (actor: AdminActor, id: string, position: number) => moveItem(actor, id, position, tableOptions);
export const setJobOpen = (actor: AdminActor, id: string, value: boolean) => setFlag(actor, id, value, { ...tableOptions, column: "is_open" });

// --- Admin: applicant tracking ---------------------------------------------------

/** How many cards each board column shows; the rest are a click away in that status's list. */
const BOARD_COLUMN_LIMIT = 40;

const selectApplication = `
  select a.*, u.name as status_changed_by_name,
    (select count(*)::int from ${APPLICATION_NOTES_TABLE} n where n.application_id = a.id) as note_count
  from ${JOB_APPLICATIONS_TABLE} a
  left join ${USERS_TABLE} u on u.id = a.status_changed_by`;

/** The optional job filter as a where clause and its parameters. */
function jobFilter(jobId: string | undefined, alias = "a"): { where: string; params: unknown[] } {
  return jobId ? { where: `where ${alias}.job_id = $1`, params: [jobId] } : { where: "", params: [] };
}

export async function listApplications(
  actor: AdminActor,
  options: ApplicationQuery,
): Promise<Paginated<Application>> {
  assertCan(actor, "careers:view");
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
    queryOne<CountRow>(`select count(*)::int as total from ${JOB_APPLICATIONS_TABLE} a ${where}`, params),
  ]);
  return { items: rows.map(toApplication), total: count?.total ?? 0, page: options.page, pageSize: ADMIN_PAGE_SIZE };
}

/** Applications per hiring stage, for the tabs. */
export async function countApplicationsByStatus(actor: AdminActor, jobId?: string): Promise<ApplicationCounts> {
  assertCan(actor, "careers:view");
  const { where, params } = jobFilter(jobId);
  const rows = await query<{ status: ApplicationStatus; total: number }>(
    `select a.status, count(*)::int as total from ${JOB_APPLICATIONS_TABLE} a ${where} group by a.status`,
    params,
  );
  const counts = Object.fromEntries(APPLICATION_STATUSES.map((status) => [status, 0])) as Record<ApplicationStatus, number>;
  for (const row of rows) counts[row.status] = row.total;
  return { ...counts, all: rows.reduce((total, row) => total + row.total, 0) };
}

/** The newest applications in every stage, for the board. */
export async function listApplicationBoard(actor: AdminActor, jobId?: string): Promise<Record<ApplicationStatus, Application[]>> {
  assertCan(actor, "careers:view");
  const { where, params } = jobFilter(jobId);
  const rows = await query<ApplicationRow>(
    `select * from (
       select ranked.*, row_number() over (partition by ranked.status order by ranked.created_at desc) as position
       from (${selectApplication} ${where}) ranked
     ) board where position <= ${BOARD_COLUMN_LIMIT}
     order by created_at desc`,
    params,
  );
  const board = Object.fromEntries(APPLICATION_STATUSES.map((status) => [status, [] as Application[]])) as Record<ApplicationStatus, Application[]>;
  for (const row of rows) board[row.status].push(toApplication(row));
  return board;
}

/** The newest applications, for the dashboard. */
export async function listRecentApplications(actor: AdminActor, limit: number): Promise<Application[]> {
  assertCan(actor, "careers:view");
  const rows = await query<ApplicationRow>(`${selectApplication} order by a.created_at desc limit $1`, [limit]);
  return rows.map(toApplication);
}

export async function getApplication(actor: AdminActor, id: string): Promise<Application | null> {
  assertCan(actor, "careers:view");
  const row = await queryOne<ApplicationRow>(`${selectApplication} where a.id = $1`, [id]);
  return row ? toApplication(row) : null;
}

export async function setApplicationStatus(actor: AdminActor, id: string, status: ApplicationStatus): Promise<void> {
  assertCan(actor, "careers:edit");
  await transaction(async (client) => {
    const current = await queryOne<{ name: string; job_title: string; status: ApplicationStatus }>(
      `select name, job_title, status from ${JOB_APPLICATIONS_TABLE} where id = $1 for update`,
      [id],
      client,
    );
    if (!current) throw new NotFoundError();
    if (current.status === status) return;
    await client.query(
      `update ${JOB_APPLICATIONS_TABLE} set status = $2, status_changed_by = $3, status_changed_at = now() where id = $1`,
      [id, status, actor.userId],
    );
    await logActivity(client, actor, {
      action: "status",
      entityType: "job_application",
      entityId: id,
      summary: `Moved ${current.name} (${current.job_title}) from ${current.status} to ${status}`,
      metadata: { from: current.status, to: status },
    });
  });
}

/** A 1–5 rating, or null to clear it. */
export async function setApplicationRating(actor: AdminActor, id: string, rating: number | null): Promise<void> {
  assertCan(actor, "careers:edit");
  const row = await queryOne<{ id: string }>(`update ${JOB_APPLICATIONS_TABLE} set rating = $2 where id = $1 returning id`, [id, rating]);
  if (!row) throw new NotFoundError();
}

export async function listApplicationNotes(actor: AdminActor, applicationId: string): Promise<RecordNote[]> {
  assertCan(actor, "careers:view");
  const rows = await query<RecordNoteRow>(
    `select n.id, n.author_id, n.body, n.created_at, u.name as author_name
     from ${APPLICATION_NOTES_TABLE} n left join ${USERS_TABLE} u on u.id = n.author_id
     where n.application_id = $1 order by n.created_at`,
    [applicationId],
  );
  return rows.map(toRecordNote);
}

export async function addApplicationNote(actor: AdminActor, applicationId: string, body: string): Promise<void> {
  assertCan(actor, "careers:edit");
  await transaction(async (client) => {
    const application = await queryOne<{ name: string }>(`select name from ${JOB_APPLICATIONS_TABLE} where id = $1`, [applicationId], client);
    if (!application) throw new NotFoundError();
    await client.query(`insert into ${APPLICATION_NOTES_TABLE} (application_id, author_id, body) values ($1, $2, $3)`, [
      applicationId,
      actor.userId,
      body,
    ]);
    await logActivity(client, actor, {
      action: "update",
      entityType: "job_application",
      entityId: applicationId,
      summary: `Added a note on ${application.name}`,
    });
  });
}

/** Authors can delete their own notes; admins can delete any. */
export async function deleteApplicationNote(actor: AdminActor, noteId: string): Promise<void> {
  assertCan(actor, "careers:edit");
  const row = await queryOne<{ id: string }>(
    `delete from ${APPLICATION_NOTES_TABLE} where id = $1 and (author_id = $2 or $3) returning id`,
    [noteId, actor.userId, actor.role === "admin"],
  );
  if (!row) throw new NotFoundError();
}

/** Signed, 10-minute download link for the applicant's CV. */
export async function getApplicationCvUrl(actor: AdminActor, application: Application): Promise<string | null> {
  assertCan(actor, "careers:view");
  if (!application.cvPath) return null;
  return signedDownloadUrl(privateBucket(), application.cvPath, application.cvFilename ?? "cv");
}

export async function deleteApplication(actor: AdminActor, id: string): Promise<void> {
  assertCan(actor, "careers:delete");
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
