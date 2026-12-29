import "server-only";
import { MAX_SCREENING_ATTEMPTS } from "@/config/screening";
import { compareCv } from "@/lib/cv-compare";
import { redact } from "@/lib/cv-redact";
import { scoreCv, scoreUnreadable } from "@/lib/cv-score";
import { readCv } from "@/lib/cv-text";
import { todayIn } from "@/lib/dates";
import { query, queryOne, transaction } from "@/lib/db";
import { downloadObject, privateBucket } from "@/lib/storage";
import { JOB_OPENINGS_TABLE } from "@/models/content";
import { JOB_SCORING_TABLE, JOB_SCREENING_CRITERIA_TABLE, JOB_SCREENING_TABLE } from "@/models/hiring";
import { JOB_APPLICATIONS_TABLE } from "@/models/inbox";
import { CV_SCREENING_TASKS_TABLE, CV_SCREENING_WORKER_TABLE, CV_SCREENINGS_TABLE, CURRENT_SCORING_SQL, OLD_SCORE_SQL } from "@/models/screening";
import { CORRECTIONS_SQL, saveScored } from "@/services/cv-results";
import type { Queryable } from "@/types/db";
import type { ClaimedTaskRow, CvOutcome, ScreeningRun } from "@/types/screening";

/*
 * The background worker. It takes the waiting CVs a few at a time, reads them, scores them with their job's setup
 * (lib/cv-score.ts, on this server) and saves the results. A job without an approved setup keeps the way it was scored
 * before (lib/cv-compare.ts). A run stops at its time budget and the next one carries
 * on, so thousands of CVs never depend on one request. Saving a result takes its CV out of the queue.
 */

/** CVs taken and saved together. */
const BATCH_SIZE = 40;
/** CVs downloaded and read at the same time. */
export const READERS = 4;
/** Longer than a run can last, so only a crashed run ever holds it to the end. */
const LEASE = "interval '6 minutes'";

/** Takes the next CVs in line, leaving those of paused jobs where they are, with what their job uses now: its approved setup, or else its earlier criteria. */
async function claim(): Promise<ClaimedTaskRow[]> {
  return query<ClaimedTaskRow>(
    `with picked as (
       select t.application_id, ${CURRENT_SCORING_SQL} as scoring_id,
         (select v.id from ${JOB_SCREENING_CRITERIA_TABLE} v where v.job_id = t.job_id order by v.version desc limit 1) as criteria_id
       from ${CV_SCREENING_TASKS_TABLE} t
       join ${JOB_SCREENING_TABLE} s on s.job_id = t.job_id and s.enabled
       join ${JOB_APPLICATIONS_TABLE} a on a.id = t.application_id and a.screening_allowed
       join ${JOB_OPENINGS_TABLE} j on j.id = t.job_id and j.status <> 'paused'
       where t.status = 'queued' and t.run_after <= now()
       order by t.created_at limit ${BATCH_SIZE} for update of t skip locked
     ), claimed as (
       update ${CV_SCREENING_TASKS_TABLE} t set status = 'checking', criteria_id = p.criteria_id, scoring_id = p.scoring_id, error = null
       from picked p where p.application_id = t.application_id
       returning t.application_id, t.criteria_id, t.scoring_id
     )
     select q.application_id, v.setup, ${CORRECTIONS_SQL} as corrections, c.required_skills, c.preferred_skills, c.min_experience_years, c.certifications, c.qualifications, c.portfolio,
       a.name, a.email, a.phone, a.cover_letter, a.portfolio_url, a.screening_answers, a.cv_path, a.cv_hash
     from claimed q
     join ${JOB_APPLICATIONS_TABLE} a on a.id = q.application_id
     left join ${JOB_SCORING_TABLE} v on v.id = q.scoring_id
     left join ${JOB_SCREENING_CRITERIA_TABLE} c on c.id = q.criteria_id`,
  );
}

/**
 * CVs that didn't get a result: for a person to read, or to try again a little later. After three tries they go to a
 * person too. Returns how many now need a person.
 */
async function setAside(items: { id: string; kind: "review" | "retry"; reason: string }[]): Promise<number> {
  if (items.length === 0) return 0;
  const rows = await query<{ status: string }>(
    `update ${CV_SCREENING_TASKS_TABLE} t set
       status = case when i.kind = 'review' then 'review' when t.attempts + 1 >= ${MAX_SCREENING_ATTEMPTS} then 'failed' else 'queued' end,
       attempts = t.attempts + 1, run_after = now() + (t.attempts + 1) * interval '10 minutes', error = i.reason
     from jsonb_to_recordset($1::jsonb) as i(id uuid, kind text, reason text)
     where t.application_id = i.id and t.status = 'checking'
     returning t.status`,
    [JSON.stringify(items)],
  );
  return rows.filter((row) => row.status !== "queued").length;
}

/** Reads one CV and scores it for its job. */
export async function checkCv(row: ClaimedTaskRow, today: string): Promise<CvOutcome> {
  const id = row.application_id;
  if (!row.setup && !row.required_skills) return { id, kind: "review", reason: "This job has no scoring setup yet." };
  if (!row.cv_path) return { id, kind: "review", reason: "There is no CV on this application." };
  let file: Buffer;
  try {
    file = await downloadObject(privateBucket(), row.cv_path);
  } catch (error) {
    console.error("[cv-screening] could not download a CV", { application: id, error: error instanceof Error ? error.message : "unknown" });
    return { id, kind: "retry", reason: "The CV file couldn’t be opened from storage." };
  }
  const read = await readCv(file);
  if (!read.ok) return row.setup && !read.opens ? { id, kind: "scored", scored: scoreUnreadable(row.setup, read.reason) } : { id, kind: "review", reason: read.reason };
  // Personal details come out first, so none can count towards a match or end up in a quote.
  const clean = (text: string | null) => (text ? redact(text, row) : null);
  if (row.setup) {
    const answers = [...row.screening_answers.map((item) => item.answer), row.cover_letter].filter(Boolean).join("\n");
    return { id, kind: "scored", scored: scoreCv(row.setup, redact(read.text, row), [read.text, ...read.links].join("\n"), clean(answers) ?? "", row.corrections ?? {}, today) };
  }
  const criteria = {
    requiredSkills: row.required_skills ?? [],
    preferredSkills: row.preferred_skills ?? [],
    minExperienceYears: row.min_experience_years,
    certifications: row.certifications ?? [],
    qualifications: row.qualifications ?? [],
    portfolio: row.portfolio ?? [],
  };
  const material = {
    cv: redact(read.text, row),
    answers: clean(row.screening_answers.map((item) => item.answer).join("\n")),
    coverLetter: clean(row.cover_letter),
    portfolio: clean(row.portfolio_url && `Portfolio: ${row.portfolio_url}`),
  };
  return { id, kind: "done", assessment: compareCv(criteria, material, today) };
}

/** Runs `work` over the items, a few at a time. */
export async function inParallel<T, R>(items: T[], width: number, work: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(width, items.length) }, async () => {
      while (next < items.length) {
        const index = next;
        next += 1;
        results[index] = await work(items[index]);
      }
    }),
  );
  return results;
}

/** Saves results and takes their CVs out of the queue, together or not at all. Returns how many were saved. */
async function save(outcomes: CvOutcome[]): Promise<number> {
  const found = outcomes.filter((item) => item.kind === "scored" || item.kind === "done");
  if (found.length === 0) return 0;
  return transaction(async (client) => {
    // Still wanted: not deleted, rechecked or withdrawn while it was read.
    const wanted = await query<{ id: string; job_id: string; scoring_id: string | null; requested_by: string | null }>(
      `select application_id as id, job_id, scoring_id, requested_by from ${CV_SCREENING_TASKS_TABLE}
       where status = 'checking' and application_id = any($1::uuid[]) order by application_id for update`,
      [found.map((item) => item.id)],
      client,
    );
    if (wanted.length === 0) return 0;
    const tasks = new Map(wanted.map((row) => [row.id, row]));
    await saveScored(
      client,
      found.flatMap((item) => {
        const task = tasks.get(item.id);
        return item.kind === "scored" && task?.scoring_id ? [{ applicationId: item.id, jobId: task.job_id, scoringId: task.scoring_id, requestedBy: task.requested_by, scored: item.scored }] : [];
      }),
    );
    await saveOld(client, found.filter((item) => item.kind === "done" && tasks.has(item.id)));
    await query(`delete from ${CV_SCREENING_TASKS_TABLE} where application_id = any($1::uuid[])`, [wanted.map((row) => row.id)], client);
    return wanted.length;
  });
}

/** Results of jobs that have no approved setup yet, scored with their earlier criteria. */
async function saveOld(client: Queryable, outcomes: CvOutcome[]): Promise<void> {
  const done = outcomes.filter((item) => item.kind === "done");
  if (done.length === 0) return;
  const rows = done.map(({ id, assessment }) => ({
    id,
    part_required: assessment.parts.required,
    part_experience: assessment.parts.experience,
    part_preferred: assessment.parts.preferred,
    part_portfolio: assessment.parts.portfolio,
    part_qualifications: assessment.parts.qualifications,
    assessments: assessment.assessments,
    matched_skills: assessment.matchedSkills,
    experience_years: assessment.experienceYears,
    experience_summary: assessment.experienceSummary,
    summary: assessment.summary,
    review_reasons: assessment.reviewReasons,
  }));
  await query(`update ${CV_SCREENINGS_TABLE} set latest = false where application_id = any($1::uuid[]) and latest`, [done.map((item) => item.id)], client);
  await query(
    `insert into ${CV_SCREENINGS_TABLE}
         (application_id, job_id, criteria_id, score, part_required, part_experience, part_preferred, part_portfolio, part_qualifications,
          assessments, matched_skills, experience_years, experience_summary, summary, needs_review, review_reasons, requested_by, cv_path, cv_filename)
       select t.application_id, t.job_id, t.criteria_id, ${OLD_SCORE_SQL}, r.part_required, r.part_experience, r.part_preferred, r.part_portfolio,
         r.part_qualifications, r.assessments, r.matched_skills, r.experience_years, r.experience_summary, r.summary,
         cardinality(r.review_reasons) > 0 or ${OLD_SCORE_SQL} is null, r.review_reasons, t.requested_by, a.cv_path, a.cv_filename
       from jsonb_to_recordset($1::jsonb) as r(id uuid, part_required real, part_experience real, part_preferred real, part_portfolio real,
         part_qualifications real, assessments jsonb, matched_skills text[], experience_years real, experience_summary text, summary text,
         review_reasons text[])
       join ${CV_SCREENING_TASKS_TABLE} t on t.application_id = r.id
       join ${JOB_SCREENING_TABLE} s on s.job_id = t.job_id
       join ${JOB_APPLICATIONS_TABLE} a on a.id = r.id`,
    [JSON.stringify(rows)],
    client,
  );
}

/** CVs a crashed run left half done. It costs each a try, so a file that brings the worker down can't do so for ever. */
async function recover(): Promise<number> {
  const left = await query<{ id: string }>(`select application_id as id from ${CV_SCREENING_TASKS_TABLE} where status = 'checking'`);
  return setAside(left.map(({ id }) => ({ id, kind: "retry", reason: "The check stopped partway. Read this CV by hand." })));
}

/**
 * One run of the worker, for about `budgetMs` at most. Runs never overlap: the second one finds the first at work
 * and leaves. What stopped a run is kept for HR to read.
 */
export async function runScreening(budgetMs: number): Promise<ScreeningRun> {
  const run: ScreeningRun = { busy: false, saved: 0, review: 0, problem: null };
  const deadline = Date.now() + budgetMs;
  const lease = await queryOne(`update ${CV_SCREENING_WORKER_TABLE} set running_until = now() + ${LEASE} where id and running_until <= now() returning id`);
  if (!lease) return { ...run, busy: true };
  try {
    run.review += await recover();
    const today = todayIn();
    while (Date.now() < deadline) {
      const claimed = await claim();
      if (claimed.length === 0) break;
      const outcomes = await inParallel(claimed, READERS, (row) => checkCv(row, today));
      run.saved += await save(outcomes);
      run.review += await setAside(outcomes.flatMap((item) => (item.kind === "review" || item.kind === "retry" ? [item] : [])));
    }
  } catch (error) {
    console.error("[cv-screening] run stopped", error);
    run.problem = "The last run stopped on an unexpected error. It carries on by itself on the next one.";
  } finally {
    await query(`update ${CV_SCREENING_WORKER_TABLE} set running_until = now(), last_run_at = now(), problem = $1 where id`, [run.problem]);
  }
  return run;
}
