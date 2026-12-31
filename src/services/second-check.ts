import "server-only";
import { createHash } from "node:crypto";
import { CV_READERS } from "@/config/screening";
import { redact } from "@/lib/cv-redact";
import { readCv } from "@/lib/cv-text";
import { query, queryOne, transaction } from "@/lib/db";
import { inParallel } from "@/lib/parallel";
import { richTextToPlain } from "@/lib/rich-text";
import { countSkills, matchOf, skillTerms, skillWeights } from "@/lib/second-check";
import { downloadObject, privateBucket } from "@/lib/storage";
import { JOB_OPENINGS_TABLE } from "@/models/content";
import { JOB_SCORING_TABLE } from "@/models/hiring";
import { JOB_APPLICATIONS_TABLE } from "@/models/inbox";
import { CV_JOB_MATCHES_TABLE, CV_SCREENING_WORKER_TABLE, CV_SCREENINGS_TABLE, CV_SKILL_COUNTS_TABLE } from "@/models/screening";
import type { CvToCountRow, LiveJobRow, SkillCounts, SkillTerm } from "@/types/second-check";

/*
 * The second check, in the background (lib/second-check.ts has the sums). Every CV we may check is compared with every
 * live job. A new CV or a changed job shifts everyone's numbers a little, so they are all worked out together, with one
 * version and date. Nobody is told: the screens show what the numbers say when they are opened.
 */

const BATCH_SIZE = 40;

const keyOf = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");

/** An application `a` whose CV counts here: allowed, and not a second CV of someone who is already in. */
const COUNTED_SQL = "a.screening_allowed and a.joined_to is null and a.cv_path is not null";

const jobText = (job: LiveJobRow) => [job.title, job.summary, richTextToPlain(job.body), ...job.responsibilities, ...job.requirements, ...job.nice_to_have].join("\n");

const readLiveJobs = () =>
  query<LiveJobRow>(
    `select j.id, j.title, j.summary, j.body, j.responsibilities, j.requirements, j.nice_to_have, s.setup
     from ${JOB_OPENINGS_TABLE} j
     join lateral (select v.setup from ${JOB_SCORING_TABLE} v where v.job_id = j.id and v.version is not null order by v.version desc limit 1) s on true
     where j.status = 'open' order by j.id`,
  );

/** What a CV shows of the skills; null when its file couldn't be opened. One that can't be read shows none. */
async function countCv(row: CvToCountRow, terms: SkillTerm[]): Promise<SkillCounts | null> {
  try {
    const read = await readCv(await downloadObject(privateBucket(), row.cv_path));
    return read.ok ? countSkills(redact(read.text, row), terms) : {};
  } catch (error) {
    console.error("[second-check] could not open a CV", { application: row.id, error: error instanceof Error ? error.message : "unknown" });
    return null;
  }
}

/** Reads the CVs that are new, or were read for other skills. A person's best-scoring file speaks for them. False when time ran out first. */
async function countCvs(terms: SkillTerm[], termsKey: string, deadline: number): Promise<boolean> {
  while (Date.now() < deadline) {
    const rows = await query<CvToCountRow>(
      `select a.id, a.name, a.email, a.phone, coalesce(r.cv_path, a.cv_path) as cv_path
       from ${JOB_APPLICATIONS_TABLE} a
       left join ${CV_SCREENINGS_TABLE} r on r.application_id = a.id and r.latest
       left join ${CV_SKILL_COUNTS_TABLE} c on c.application_id = a.id
       where ${COUNTED_SQL} and (c.application_id is null or c.terms_key <> $1 or c.cv_path <> coalesce(r.cv_path, a.cv_path)
         or (c.counts is null and c.read_at < now() - interval '1 day'))
       order by a.created_at limit ${BATCH_SIZE}`,
      [termsKey],
    );
    if (rows.length === 0) return true;
    const read = await inParallel(rows, CV_READERS, async (row) => ({ id: row.id, cv_path: row.cv_path, counts: await countCv(row, terms) }));
    // Only for those still allowed: someone may have opted out while their CV was read.
    await query(
      `insert into ${CV_SKILL_COUNTS_TABLE} (application_id, cv_path, terms_key, counts)
       select a.id, c.cv_path, $2, nullif(c.counts, 'null'::jsonb)
       from jsonb_to_recordset($1::jsonb) as c(id uuid, cv_path text, counts jsonb)
       join ${JOB_APPLICATIONS_TABLE} a on a.id = c.id and ${COUNTED_SQL}
       on conflict (application_id) do update set cv_path = excluded.cv_path, terms_key = excluded.terms_key, counts = excluded.counts, read_at = now()`,
      [JSON.stringify(read), termsKey],
    );
  }
  return false;
}

/** Drops the numbers of people who opted out, or whose application was joined to another. */
async function forgetOthers(): Promise<void> {
  for (const table of [CV_SKILL_COUNTS_TABLE, CV_JOB_MATCHES_TABLE]) {
    await query(`delete from ${table} c using ${JOB_APPLICATIONS_TABLE} a where a.id = c.application_id and not (${COUNTED_SQL})`);
  }
}

/**
 * Brings the second check up to date, until `deadline`. What isn't finished is left for the next run, and the numbers
 * from before stay until then. A job that isn't live any more keeps its last ones, so its list stays in order.
 */
export async function runSecondCheck(deadline: number): Promise<void> {
  await forgetOthers();
  const jobs = await readLiveJobs();
  if (jobs.length === 0) return;
  const terms = skillTerms(jobs.map((job) => job.setup));
  const termsKey = keyOf(terms);
  if (!(await countCvs(terms, termsKey, deadline))) return;

  const texts = jobs.map((job) => ({ id: job.id, counts: countSkills(jobText(job), terms) }));
  const now = await queryOne<{ cvs: string | null; match_key: string | null }>(
    `select (select md5(string_agg(c.application_id::text || c.counts::text, ',' order by c.application_id)) from ${CV_SKILL_COUNTS_TABLE} c where c.counts is not null) as cvs,
       w.match_key from ${CV_SCREENING_WORKER_TABLE} w where w.id`,
  );
  const matchKey = keyOf([termsKey, texts, now?.cvs]);
  if (now?.match_key === matchKey) return;

  const cvs = await query<{ id: string; counts: SkillCounts }>(`select application_id as id, counts from ${CV_SKILL_COUNTS_TABLE} where counts is not null`);
  const weights = skillWeights([...texts, ...cvs].map((item) => item.counts));
  const matches = cvs.flatMap((cv) => texts.map((job) => ({ application_id: cv.id, job_id: job.id, match: matchOf(cv.counts, job.counts, weights) })));
  await transaction(async (client) => {
    const round = await queryOne<{ version: number }>(
      `update ${CV_SCREENING_WORKER_TABLE} set match_version = match_version + 1, match_key = $1 where id returning match_version as version`,
      [matchKey],
      client,
    );
    await query(
      `insert into ${CV_JOB_MATCHES_TABLE} (application_id, job_id, match, version)
       select m.application_id, m.job_id, m.match, $2
       from jsonb_to_recordset($1::jsonb) as m(application_id uuid, job_id uuid, match numeric)
       join ${JOB_APPLICATIONS_TABLE} a on a.id = m.application_id and ${COUNTED_SQL}
       join ${JOB_OPENINGS_TABLE} j on j.id = m.job_id
       on conflict (application_id, job_id) do update set match = excluded.match, version = excluded.version, checked_at = now()`,
      [JSON.stringify(matches), round?.version],
      client,
    );
  });
}
