import "server-only";
import { randomUUID } from "node:crypto";
import { cacheLife, cacheTag } from "next/cache";
import { jobStatusChanges, jobStatuses } from "@/config/hiring";
import { GENERAL_APPLICATION } from "@/config/options";
import { formatDate, todayIn } from "@/lib/dates";
import { query, queryOne, transaction } from "@/lib/db";
import { ConflictError, NotFoundError, rethrowUnique } from "@/lib/errors";
import { answersFor } from "@/lib/screening";
import { copySlug, deadlinePassed, nextJobStatus } from "@/lib/hiring";
import { applicantHref } from "@/lib/hiring-links";
import { assertCan } from "@/lib/permissions";
import { cacheTags } from "@/lib/revalidate";
import { createSignedUpload, objectExists, privateBucket } from "@/lib/storage";
import { plural } from "@/lib/text";
import { JOB_COLUMNS, JOB_FROM, JOB_OPENINGS_TABLE, PUBLIC_JOB_SQL, toJobOpening } from "@/models/content";
import { DEPARTMENTS_TABLE } from "@/models/hiring";
import { JOB_APPLICATIONS_TABLE } from "@/models/inbox";
import { logActivity } from "@/services/activity-log";
import { queueApplication } from "@/services/cv-screening-queue";
import { copyJobScreening, saveJobScreening } from "@/services/job-screening";
import { notify } from "@/services/notifications";
import { searchPatterns } from "@/services/search";
import { jsonb, moveItem, nextSortOrder } from "@/services/shared";
import type { AdminActor } from "@/types/auth";
import type { CountRow, Queryable, SlugRow } from "@/types/db";
import type { JobFilters, JobList, JobStatusResult } from "@/types/hiring";
import type { JobOpening, JobOpeningRow } from "@/types/models/content";
import { JOB_STATUSES, type JobScreening, type JobStatus, type JobStatusChange, type ScreeningAnswer } from "@/types/models/hiring";
import type { EnquirySender, EntityOption, NewApplication, SavedJob, SignedUpload } from "@/types/services";
import type { JobOpeningInput } from "@/types/validations";

const ENTITY = "job_opening";
const SLUG_TAKEN = "Another job opening already uses this slug.";

// --- Public (cached) -----------------------------------------------------------

/**
 * Open jobs whose deadline hasn't passed. Cached until a job or department is saved, and refreshed daily so a job
 * drops off on its deadline.
 */
export async function listOpenJobs(): Promise<JobOpening[]> {
  "use cache";
  cacheTag(cacheTags.jobs);
  try {
    const rows = await query<JobOpeningRow>(`select ${JOB_COLUMNS} from ${JOB_FROM} where ${PUBLIC_JOB_SQL} order by j.sort_order, j.title`);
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
  const row = await queryOne<JobOpeningRow>(`select ${JOB_COLUMNS} from ${JOB_FROM} where j.slug = $1 and ${PUBLIC_JOB_SQL}`, [slug]);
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

/** Saves an application from the Careers page; it shows as New on the Applicants board. Returns its id. */
export async function createApplication(input: NewApplication, sender: EnquirySender): Promise<string> {
  const recent = await queryOne<CountRow>(
    `select count(*)::int as total from ${JOB_APPLICATIONS_TABLE} where ip_hash = $1 and created_at > now() - interval '1 hour'`,
    [sender.ipHash],
  );
  if ((recent?.total ?? 0) >= APPLICATIONS_PER_HOUR) {
    throw new ConflictError("You've sent several applications already. Please try again in an hour.");
  }

  let jobTitle = GENERAL_APPLICATION;
  let answers: ScreeningAnswer[] = [];
  if (input.jobId) {
    const job = await queryOne<{ title: string; screening_questions: string[] }>(
      `select j.title, j.screening_questions from ${JOB_OPENINGS_TABLE} j where j.id = $1 and ${PUBLIC_JOB_SQL}`,
      [input.jobId],
    );
    if (!job) throw new ConflictError("This role is no longer open. Pick another, or send a general application.", "jobId");
    jobTitle = job.title;
    const complete = answersFor(job.screening_questions, input.answers);
    if (!complete) throw new ConflictError("Please answer every question for this role. If you did, reload the page: the questions have changed.", "answers");
    answers = complete;
  }

  if (!(await objectExists(privateBucket(), input.cvPath))) {
    throw new ConflictError("Your CV didn't finish uploading. Please attach it again.", "cv");
  }

  return transaction(async (client) => {
    const row = await queryOne<{ id: string }>(
      `insert into ${JOB_APPLICATIONS_TABLE}
         (job_id, job_title, name, email, phone, portfolio_url, cover_letter, cv_path, cv_filename, ip_hash, screening_answers, screening_allowed)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) returning id`,
      [
        input.jobId,
        jobTitle,
        input.name,
        input.email.toLowerCase(),
        input.phone,
        input.portfolioUrl,
        input.coverLetter,
        input.cvPath,
        input.cvFilename,
        sender.ipHash,
        jsonb(answers),
        input.jobId !== null && input.screeningNotice,
      ],
      client,
    );
    if (!row) throw new Error("Insert returned no row");
    // Only takes a place in the queue: the CV is read later, in the background.
    await queueApplication(client, row.id);
    await notify(
      client,
      { permission: "applicants:view" },
      { type: "application", title: `${input.name} applied`, message: jobTitle, link: applicantHref(row.id) },
    );
    return row.id;
  });
}

// --- Admin: openings -------------------------------------------------------------

/** The filters other than the status as where clauses, so the status tabs can count under them. */
function jobWhere(filters: JobFilters, params: unknown[]): string[] {
  const where: string[] = [];
  const add = (sql: (n: number) => string, value: unknown) => {
    params.push(value);
    where.push(sql(params.length));
  };
  if (filters.search) add((n) => `concat_ws(' ', j.title, j.slug, d.name, j.location) ilike all ($${n})`, searchPatterns(filters.search));
  if (filters.department) add((n) => `j.department_id = $${n}`, filters.department);
  if (filters.type) add((n) => `j.employment_type = $${n}`, filters.type);
  if (filters.location) add((n) => `j.location = $${n}`, filters.location);
  return where;
}

/**
 * The jobs matching the filters, in the order the Careers page lists them, each with its applicant counts and its
 * place in the whole list; and how many match per status, for the tabs.
 */
export async function listJobs(actor: AdminActor, filters: JobFilters = {}): Promise<JobList> {
  assertCan(actor, "jobs:view");
  const params: unknown[] = [];
  const where = jobWhere(filters, params);
  const countWhere = where.length ? `where ${where.join(" and ")}` : "";
  const listParams = [...params];
  if (filters.status) {
    listParams.push(filters.status);
    where.push(`j.status = $${listParams.length}`);
  }
  const listWhere = where.length ? `where ${where.join(" and ")}` : "";
  const [rows, counts] = await Promise.all([
    query<JobOpeningRow & { total: number }>(
      `with ranked as (
         select id, (row_number() over (order by sort_order, title, id) - 1)::int as position, (count(*) over ())::int as total
         from ${JOB_OPENINGS_TABLE}
       )
       select ${JOB_COLUMNS}, r.position, r.total,
         (select count(*)::int from ${JOB_APPLICATIONS_TABLE} a where a.job_id = j.id) as application_count,
         (select count(*)::int from ${JOB_APPLICATIONS_TABLE} a where a.job_id = j.id and a.status = 'new') as new_application_count
       from ${JOB_FROM} join ranked r on r.id = j.id
       ${listWhere}
       order by j.sort_order, j.title, j.id`,
      listParams,
    ),
    query<{ status: JobStatus; total: number }>(`select j.status, count(*)::int as total from ${JOB_FROM} ${countWhere} group by j.status`, params),
  ]);
  const tally = Object.fromEntries(JOB_STATUSES.map((status) => [status, 0])) as Record<JobStatus, number>;
  for (const row of counts) tally[row.status] = row.total;
  return {
    jobs: rows.map(toJobOpening),
    counts: { ...tally, all: counts.reduce((total, row) => total + row.total, 0) },
    total: rows[0]?.total ?? 0,
  };
}

/** Every location a job has used, for the filter and the form's suggestions. */
export async function listJobLocations(actor: AdminActor): Promise<string[]> {
  assertCan(actor, "jobs:view");
  const rows = await query<{ location: string }>(`select distinct location from ${JOB_OPENINGS_TABLE} order by location`);
  return rows.map((row) => row.location);
}

/** Every job by title, for the applicant board's job filter. */
export async function listJobOptions(actor: AdminActor): Promise<EntityOption[]> {
  assertCan(actor, "applicants:view");
  const rows = await query<{ id: string; title: string }>(`select id, title from ${JOB_OPENINGS_TABLE} order by title`);
  return rows.map((row) => ({ id: row.id, label: row.title }));
}

async function readJob(id: string, client?: Queryable): Promise<JobOpening | null> {
  const row = await queryOne<JobOpeningRow>(
    `select ${JOB_COLUMNS},
       (select count(*)::int from ${JOB_APPLICATIONS_TABLE} a where a.job_id = j.id) as application_count,
       (select count(*)::int from ${JOB_APPLICATIONS_TABLE} a where a.job_id = j.id and a.status = 'new') as new_application_count
     from ${JOB_FROM} where j.id = $1`,
    [id],
    client,
  );
  return row ? toJobOpening(row) : null;
}

export async function getJob(actor: AdminActor, id: string): Promise<JobOpening | null> {
  assertCan(actor, "jobs:view");
  return readJob(id);
}

/** A job can go on the site only before its deadline: publishing with a past date would hide it at once. */
function assertDeadlineAhead(closesAt: string | null): void {
  if (deadlinePassed(closesAt, todayIn())) {
    throw new ConflictError("This date has passed. Pick a later one, or clear it, to publish the job.", "closesAt");
  }
}

/** The department must exist and be switched on, unless the job is already in it. */
async function assertDepartmentUsable(client: Queryable, departmentId: string, currentId: string | null): Promise<void> {
  const department = await queryOne<{ name: string; active: boolean }>(`select name, active from ${DEPARTMENTS_TABLE} where id = $1`, [departmentId], client);
  if (!department) throw new ConflictError("That department no longer exists. Pick another.", "departmentId");
  if (!department.active && departmentId !== currentId) {
    throw new ConflictError(`“${department.name}” is switched off. Pick another department, or switch it on in Settings.`, "departmentId");
  }
}

const values = (input: JobOpeningInput) => [
  input.slug,
  input.title,
  input.departmentId,
  input.location,
  input.employmentType,
  input.workMode,
  input.positionsCount,
  input.salaryMin,
  input.salaryMax,
  input.salaryRange,
  input.summary,
  jsonb(input.body),
  input.closesAt,
  input.requirements,
  input.responsibilities,
  input.niceToHave,
  input.benefits,
  input.screeningQuestions,
];

const screeningOf = (input: JobOpeningInput): Omit<JobScreening, "version"> => ({
  enabled: input.screeningEnabled,
  weights: {
    required: input.weightRequired,
    experience: input.weightExperience,
    preferred: input.weightPreferred,
    portfolio: input.weightPortfolio,
    qualifications: input.weightQualifications,
  },
  recommendedScore: input.recommendedScore,
  criteria: {
    requiredSkills: input.requiredSkills,
    preferredSkills: input.preferredSkills,
    minExperienceYears: input.minExperienceYears,
    certifications: input.certifications,
    qualifications: input.qualifications,
    portfolio: input.portfolioCriteria,
  },
});

/** Saves a new job as a draft, or publishes it straight away (which needs the publish permission). */
export async function createJob(actor: AdminActor, input: JobOpeningInput, publish: boolean): Promise<JobOpening> {
  assertCan(actor, "jobs:create");
  if (publish) {
    assertCan(actor, "jobs:publish");
    assertDeadlineAhead(input.closesAt);
  }
  try {
    return await transaction(async (client) => {
      await assertDepartmentUsable(client, input.departmentId, null);
      const sortOrder = await nextSortOrder(client, JOB_OPENINGS_TABLE);
      const row = await queryOne<{ id: string }>(
        `insert into ${JOB_OPENINGS_TABLE}
           (slug, title, department_id, location, employment_type, work_mode, positions_count, salary_min, salary_max, salary_range,
            summary, body, closes_at, requirements, responsibilities, nice_to_have, benefits, screening_questions, sort_order, status, published_at, created_by)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20::text,
                 case when $20::text = 'open' then now() end, $21)
         returning id`,
        [...values(input), sortOrder, publish ? "open" : "draft", actor.userId],
        client,
      );
      if (!row) throw new Error("Insert returned no row");
      await logActivity(client, actor, {
        action: publish ? "publish" : "create",
        entityType: ENTITY,
        entityId: row.id,
        summary: publish ? `Created and published job opening “${input.title}”` : `Created job opening “${input.title}” as a draft`,
      });
      await saveJobScreening(client, actor, { id: row.id, title: input.title }, screeningOf(input));
      const job = await readJob(row.id, client);
      if (!job) throw new Error("The new job couldn't be read back");
      return job;
    });
  } catch (error) {
    rethrowUnique(error, "slug", SLUG_TAKEN);
  }
}

/** What the site shows of a job, to tell whether a save changed it. */
const publicDetails = (job: JobOpening): string =>
  JSON.stringify([
    job.slug, job.title, job.departmentId, job.location, job.employmentType, job.workMode, job.positionsCount, job.salaryMin, job.salaryMax, job.salaryRange,
    job.summary, job.body, job.closesAt, job.requirements, job.responsibilities, job.niceToHave, job.benefits, job.screeningQuestions, job.screeningEnabled,
  ]);

/** Saves a job's details. `publish` also publishes a draft; any other job keeps its status. */
export async function updateJob(actor: AdminActor, id: string, input: JobOpeningInput, publish: boolean): Promise<SavedJob> {
  assertCan(actor, "jobs:edit");
  try {
    return await transaction(async (client) => {
      const previous = await queryOne<{ slug: string; status: JobStatus; department_id: string }>(
        `select slug, status, department_id from ${JOB_OPENINGS_TABLE} where id = $1 for update`,
        [id],
        client,
      );
      const before = await readJob(id, client);
      if (!previous || !before) throw new NotFoundError();
      const publishing = publish && previous.status === "draft";
      if (publishing) {
        assertCan(actor, "jobs:publish");
        assertDeadlineAhead(input.closesAt);
      }
      await assertDepartmentUsable(client, input.departmentId, previous.department_id);
      await client.query(
        `update ${JOB_OPENINGS_TABLE} set
           slug = $1, title = $2, department_id = $3, location = $4, employment_type = $5, work_mode = $6, positions_count = $7,
           salary_min = $8, salary_max = $9, salary_range = $10, summary = $11, body = $12, closes_at = $13, requirements = $14,
           responsibilities = $15, nice_to_have = $16, benefits = $17, screening_questions = $18,
           status = case when $19 then 'open' else status end,
           published_at = case when $19 then coalesce(published_at, now()) else published_at end
         where id = $20`,
        [...values(input), publishing, id],
      );
      const cvsQueued = await saveJobScreening(client, actor, { id, title: input.title }, screeningOf(input));
      await logActivity(client, actor, {
        action: publishing ? "publish" : "update",
        entityType: ENTITY,
        entityId: id,
        summary: publishing ? `Published job opening “${input.title}”` : `Updated job opening “${input.title}”`,
      });
      const job = await readJob(id, client);
      if (!job) throw new NotFoundError();
      return { job, previousSlug: previous.slug, publicChanged: publicDetails(before) !== publicDetails(job), cvsQueued };
    });
  } catch (error) {
    rethrowUnique(error, "slug", SLUG_TAKEN);
  }
}

/**
 * Publishes, pauses, closes or reopens a job. Only open jobs are on the site and take applications; closing keeps
 * every applicant and their history. A job can't go back on the site once its deadline has passed.
 */
export async function setJobStatus(actor: AdminActor, id: string, change: JobStatusChange): Promise<JobStatusResult> {
  assertCan(actor, "jobs:publish");
  const rule = jobStatusChanges[change];
  return transaction(async (client) => {
    const current = await queryOne<{ title: string; slug: string; status: JobStatus; closes_at: string | null }>(
      `select title, slug, status, closes_at::text as closes_at from ${JOB_OPENINGS_TABLE} where id = $1 for update`,
      [id],
      client,
    );
    if (!current) throw new NotFoundError();
    const next = nextJobStatus(current.status, change);
    if (!next) throw new ConflictError(`This job is ${jobStatuses[current.status].label.toLowerCase()} now, so it can’t be ${rule.past}.`);
    if (next === "open" && deadlinePassed(current.closes_at, todayIn())) {
      throw new ConflictError(`Its application deadline (${formatDate(current.closes_at)}) has passed. Edit the job to move or clear it first.`);
    }
    await client.query(
      `update ${JOB_OPENINGS_TABLE} set status = $2::text,
         published_at = case when $2::text = 'open' then coalesce(published_at, now()) else published_at end,
         closed_at = case when $2::text = 'closed' then now() when $2::text = 'open' then null else closed_at end
       where id = $1`,
      [id, next],
    );
    await logActivity(client, actor, {
      action: change,
      entityType: ENTITY,
      entityId: id,
      summary: `${rule.past[0].toUpperCase()}${rule.past.slice(1)} job opening “${current.title}”`,
      metadata: { from: current.status, to: next },
    });
    return { slug: current.slug, status: next };
  });
}

/** Copies a job as a new draft with a free slug and no deadline, for hiring the same role again. Returns the copy's id. */
export async function duplicateJob(actor: AdminActor, id: string): Promise<string> {
  assertCan(actor, "jobs:create");
  return transaction(async (client) => {
    const source = await queryOne<{ title: string; slug: string }>(`select title, slug from ${JOB_OPENINGS_TABLE} where id = $1`, [id], client);
    if (!source) throw new NotFoundError();
    // Slugs are lowercase letters, numbers and hyphens, so they need no escaping in a LIKE pattern.
    const taken = await query<SlugRow>(`select slug from ${JOB_OPENINGS_TABLE} where slug like $1`, [`${source.slug}-copy%`], client);
    const slug = copySlug(source.slug, new Set(taken.map((row) => row.slug)));
    const title = `${source.title.slice(0, 113)} (copy)`;
    const sortOrder = await nextSortOrder(client, JOB_OPENINGS_TABLE);
    const row = await queryOne<{ id: string }>(
      `insert into ${JOB_OPENINGS_TABLE}
         (slug, title, department_id, location, employment_type, work_mode, positions_count, salary_min, salary_max, salary_range,
          summary, body, requirements, responsibilities, nice_to_have, benefits, screening_questions, sort_order, status, created_by)
       select $2, $3, department_id, location, employment_type, work_mode, positions_count, salary_min, salary_max, salary_range,
          summary, body, requirements, responsibilities, nice_to_have, benefits, screening_questions, $4, 'draft', $5
       from ${JOB_OPENINGS_TABLE} where id = $1
       returning id`,
      [id, slug, title, sortOrder, actor.userId],
      client,
    );
    if (!row) throw new NotFoundError();
    await copyJobScreening(client, actor, id, row.id);
    await logActivity(client, actor, {
      action: "duplicate",
      entityType: ENTITY,
      entityId: row.id,
      summary: `Duplicated job opening “${source.title}” as a draft`,
      metadata: { from: id },
    });
    return row.id;
  });
}

/** Deletes a job nobody applied to. One with applicants is closed instead, so their applications keep their job. */
export async function deleteJob(actor: AdminActor, id: string): Promise<{ slug: string }> {
  assertCan(actor, "jobs:delete");
  return transaction(async (client) => {
    const current = await queryOne<{ title: string; slug: string; applicants: number }>(
      `select j.title, j.slug, (select count(*)::int from ${JOB_APPLICATIONS_TABLE} a where a.job_id = j.id) as applicants
       from ${JOB_OPENINGS_TABLE} j where j.id = $1 for update`,
      [id],
      client,
    );
    if (!current) throw new NotFoundError();
    if (current.applicants > 0) {
      throw new ConflictError(
        `${plural(current.applicants, "person", "people")} applied to this job. Close it instead, so their applications and history stay with it.`,
      );
    }
    await client.query(`delete from ${JOB_OPENINGS_TABLE} where id = $1`, [id]);
    await logActivity(client, actor, { action: "delete", entityType: ENTITY, entityId: id, summary: `Deleted job opening “${current.title}”` });
    return { slug: current.slug };
  });
}

/** Moves a job to `position` in the order the Careers page lists open jobs. */
export const moveJob = (actor: AdminActor, id: string, position: number) =>
  moveItem(actor, id, position, { table: JOB_OPENINGS_TABLE, entityType: ENTITY, labelColumn: "title", module: "jobs" });
