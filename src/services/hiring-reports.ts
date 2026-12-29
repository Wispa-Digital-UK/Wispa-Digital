import "server-only";
import { DEFAULT_TIME_ZONE } from "@/config/time";
import { COMPARE } from "@/config/scoring";
import { formatWithZone, todayIn } from "@/lib/dates";
import { getPool, query, queryOne } from "@/lib/db";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { buildReport, ranked } from "@/lib/hiring-report";
import { assertCan } from "@/lib/permissions";
import { reportSheets, workbook } from "@/lib/xlsx";
import { JOB_OPENINGS_TABLE } from "@/models/content";
import { JOB_SCORING_TABLE } from "@/models/hiring";
import { JOB_APPLICATIONS_TABLE } from "@/models/inbox";
import { CV_SCREENING_TASKS_TABLE, CV_SCREENINGS_TABLE, secondCheckSql, SUGGESTION_SQL } from "@/models/screening";
import { logActivity } from "@/services/activity-log";
import type { AdminActor } from "@/types/auth";
import type { ScoringSetup } from "@/types/models/scoring";
import type { Comparison, HiringReport, ReportJobOption, ReportPerson, ReportPersonRow, ReportSource } from "@/types/reports";

/** The jobs to pick a report for: those with an approved scoring setup first, newest first. */
export async function listReportJobs(actor: AdminActor): Promise<ReportJobOption[]> {
  assertCan(actor, "applicants:view");
  return query<ReportJobOption & Record<string, unknown>>(
    `select j.id, j.title as label, exists (select 1 from ${JOB_SCORING_TABLE} s where s.job_id = j.id and s.version is not null) as approved
     from ${JOB_OPENINGS_TABLE} j order by approved desc, j.created_at desc`,
  );
}

const readJob = (where: string, value: string) =>
  queryOne<{ id: string; title: string; slug: string; positions: number; setup: ScoringSetup | null }>(
    `select j.id, j.title, j.slug, j.positions_count as positions,
       (select s.setup from ${JOB_SCORING_TABLE} s where s.job_id = j.id and s.version is not null order by s.version desc limit 1) as setup
     from ${JOB_OPENINGS_TABLE} j where ${where}`,
    [value],
  );

/** Applications with their current score. One from before the job had a scoring setup has none here. */
async function readPeople(where: string, value: string | string[]): Promise<ReportPerson[]> {
  const rows = await query<ReportPersonRow>(
    `select a.id, a.name, a.email, a.phone, a.location, a.linkedin_url, a.github_url, a.portfolio_url, coalesce(r.cv_filename, a.cv_filename) as cv_filename,
       array(select f.cv_filename from ${JOB_APPLICATIONS_TABLE} f left join ${CV_SCREENINGS_TABLE} src on src.id = r.source_id
         where (f.id = a.id or f.joined_to = a.id) and f.cv_filename is not null and f.id <> coalesce(src.application_id, a.id) order by f.created_at) as other_files,
       a.status, a.hiring_progress, a.created_at, r.total::float8 as total, ${SUGGESTION_SQL} as suggestion, r.result, ${secondCheckSql("a")}::float8 as second_check
     from ${JOB_APPLICATIONS_TABLE} a
     left join ${CV_SCREENINGS_TABLE} r on r.application_id = a.id and r.latest
     left join ${CV_SCREENING_TASKS_TABLE} t on t.application_id = a.id
     where a.joined_to is null and ${where} order by a.created_at`,
    [value],
  );
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    location: row.location,
    linkedinUrl: row.linkedin_url,
    githubUrl: row.github_url,
    portfolioUrl: row.portfolio_url,
    cvFilename: row.cv_filename,
    otherFiles: row.other_files,
    status: row.status,
    progress: row.hiring_progress,
    createdAt: row.created_at,
    total: row.total,
    suggestion: row.suggestion,
    result: row.result,
    secondCheck: row.second_check,
  }));
}

async function readSource(jobId: string): Promise<ReportSource | null> {
  const [job, people] = await Promise.all([readJob("j.id = $1", jobId), readPeople("a.job_id = $1", jobId)]);
  if (!job) throw new NotFoundError();
  return job.setup ? { job: { ...job, setup: job.setup }, people } : null;
}

const madeNow = () => formatWithZone(new Date(), "dateTime", DEFAULT_TIME_ZONE);

/** A job's report; null while its scoring setup isn't approved. */
export async function getHiringReport(actor: AdminActor, jobId: string): Promise<HiringReport | null> {
  assertCan(actor, "applicants:view");
  const source = await readSource(jobId);
  return source && buildReport(source, madeNow());
}

/** The report as an Excel file. Every download is in the activity log. */
export async function exportHiringReport(actor: AdminActor, jobId: string): Promise<{ filename: string; file: Uint8Array<ArrayBuffer> }> {
  assertCan(actor, "applicants:export");
  const source = await readSource(jobId);
  if (!source) throw new ConflictError("Approve this job’s scoring setup first. The report is built from it.");
  const file = workbook(reportSheets(buildReport(source, madeNow())));
  await logActivity(getPool(), actor, {
    action: "download",
    entityType: "job_opening",
    entityId: jobId,
    summary: `Downloaded the CV screening report for “${source.job.title}”`,
    metadata: { applicants: source.people.length },
  });
  return { filename: `${source.job.slug}-cv-screening-${todayIn(DEFAULT_TIME_ZONE)}.xlsx`, file };
}

/** Two to four people of one job, best first, for looking at side by side. Null when they can't be compared. */
export async function getComparison(actor: AdminActor, ids: string[]): Promise<Comparison | null> {
  assertCan(actor, "applicants:view");
  if (ids.length < COMPARE.from || ids.length > COMPARE.to) return null;
  const [job, people] = await Promise.all([
    readJob(`j.id = (select a.job_id from ${JOB_APPLICATIONS_TABLE} a where a.id = $1)`, ids[0]),
    readPeople(`a.id = any($1::uuid[]) and (select count(distinct coalesce(o.job_id::text, '')) from ${JOB_APPLICATIONS_TABLE} o where o.id = any($1::uuid[])) = 1`, ids),
  ]);
  const scored = ranked(people);
  return job?.setup && scored.length >= COMPARE.from ? { jobTitle: job.title, setup: job.setup, people: scored } : null;
}
