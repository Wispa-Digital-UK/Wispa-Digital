import "server-only";
import { headlineOf } from "@/lib/cv-score";
import { query } from "@/lib/db";
import { JOB_APPLICATIONS_TABLE } from "@/models/inbox";
import { CURRENT_SCORING_SQL, CV_FACT_CORRECTIONS_TABLE, CV_SCREENINGS_TABLE } from "@/models/screening";
import type { Queryable } from "@/types/db";
import type { ScoredToSave } from "@/types/scoring";

/**
 * What is known of application `a` besides its CV, as one object: whether there is a GitHub page, from the form, and
 * HR's corrections over it, the newest of each fact without those taken back. They are about the person, so every CV they
 * sent for the job is scored with them.
 */
export const CORRECTIONS_SQL = `(case when a.github_url is null then '{}'::jsonb else jsonb_build_object('github', a.github_url <> '') end || coalesce((select jsonb_object_agg(f.fact, f.value) from (
    select distinct on (c.fact) c.fact, c.value from ${CV_FACT_CORRECTIONS_TABLE} c where c.application_id = coalesce(a.joined_to, a.id) order by c.fact, c.created_at desc
  ) f where f.value is not null), '{}'::jsonb))`;

/** Adds scored results to the history as the current ones, inside the caller's transaction. Earlier results stay. */
export async function saveScored(client: Queryable, items: ScoredToSave[]): Promise<void> {
  if (items.length === 0) return;
  const rows = items.map(({ scored: { total, high, suggestion, result, reviewReasons }, ...item }) => ({
    application_id: item.applicationId,
    job_id: item.jobId,
    scoring_id: item.scoringId,
    requested_by: item.requestedBy,
    source_id: item.sourceId ?? null,
    total,
    total_high: high,
    suggestion,
    facts_to_check: result.unclear.length,
    result,
    matched_skills: result.skills.filter((skill) => skill.place !== "none").map((skill) => skill.name),
    experience_years: result.facts.years,
    summary: headlineOf(result),
    review_reasons: reviewReasons,
  }));
  await query(`update ${CV_SCREENINGS_TABLE} set latest = false where application_id = any($1::uuid[]) and latest`, [rows.map((row) => row.application_id)], client);
  await query(
    `insert into ${CV_SCREENINGS_TABLE}
       (application_id, job_id, scoring_id, requested_by, total, total_high, suggestion, facts_to_check, result, matched_skills, experience_years,
        summary, needs_review, review_reasons, source_id, cv_path, cv_filename)
     select r.application_id, r.job_id, r.scoring_id, r.requested_by, r.total, r.total_high, r.suggestion, r.facts_to_check, r.result, r.matched_skills,
       r.experience_years, r.summary, cardinality(r.review_reasons) > 0, r.review_reasons,
       r.source_id, coalesce(src.cv_path, a.cv_path), coalesce(src.cv_filename, a.cv_filename)
     from jsonb_to_recordset($1::jsonb) as r(application_id uuid, job_id uuid, scoring_id uuid, requested_by uuid, total numeric, total_high numeric,
       suggestion text, facts_to_check smallint, result jsonb, matched_skills text[], experience_years real, summary text, review_reasons text[], source_id uuid)
     join ${JOB_APPLICATIONS_TABLE} a on a.id = r.application_id
     left join ${CV_SCREENINGS_TABLE} src on src.id = r.source_id`,
    [JSON.stringify(rows)],
    client,
  );
  await refreshGroupScores(
    client,
    items.map((item) => item.applicationId),
  );
}

/**
 * For people who sent more than one CV for a job: the newest score of each file, and of those the highest, is the one
 * that counts. When it belongs to a joined application, the kept one gets a copy that says where it is from. Does
 * nothing for everyone else.
 */
export async function refreshGroupScores(client: Queryable, applicationIds: string[]): Promise<void> {
  // A copy of a score from an application that was taken apart again doesn't count any more.
  await query(
    `update ${CV_SCREENINGS_TABLE} r set latest = false from ${CV_SCREENINGS_TABLE} src
     where src.id = r.source_id and r.latest and r.application_id = any($1::uuid[])
       and not exists (select 1 from ${JOB_APPLICATIONS_TABLE} m where m.id = src.application_id and m.joined_to = r.application_id)`,
    [applicationIds],
    client,
  );
  // The rows of each group with whose file they are about; a corrected copy speaks for the file it was made from.
  const rows = await query<{ head: string; id: string; application_id: string; latest: boolean }>(
    `with heads as (
       select distinct coalesce(a.joined_to, a.id) as head from ${JOB_APPLICATIONS_TABLE} a where a.id = any($1::uuid[])
     ), members as (
       select h.head, a.id from heads h join ${JOB_APPLICATIONS_TABLE} a on a.id = h.head or a.joined_to = h.head
     ), newest as (
       select distinct on (m.head, m.id) m.head, r.id, r.application_id, r.latest, r.total, m.id = m.head as own, r.created_at
       from members m
       join ${CV_SCREENINGS_TABLE} r on r.application_id in (m.head, m.id)
       left join ${CV_SCREENINGS_TABLE} src on src.id = r.source_id
       join ${JOB_APPLICATIONS_TABLE} a on a.id = m.head
       where coalesce(src.application_id, r.application_id) = m.id and r.total is not null and r.scoring_id = ${CURRENT_SCORING_SQL}
       order by m.head, m.id, r.created_at desc, (r.application_id = m.head) desc
     )
     select distinct on (n.head) n.head, n.id, n.application_id, n.latest from newest n
     where exists (select 1 from ${CV_SCREENINGS_TABLE} x where x.application_id = n.head and x.source_id is not null)
       or exists (select 1 from ${JOB_APPLICATIONS_TABLE} j where j.joined_to = n.head)
     order by n.head, n.total desc, n.own desc, n.created_at`,
    [applicationIds],
    client,
  );
  for (const best of rows) {
    if (best.application_id === best.head && best.latest) continue;
    await query(`update ${CV_SCREENINGS_TABLE} set latest = false where application_id = $1 and latest`, [best.head], client);
    if (best.application_id === best.head) {
      await query(`update ${CV_SCREENINGS_TABLE} set latest = true where id = $1`, [best.id], client);
      continue;
    }
    await query(
      `insert into ${CV_SCREENINGS_TABLE}
         (application_id, job_id, scoring_id, requested_by, total, total_high, suggestion, facts_to_check, result, matched_skills, experience_years,
          summary, needs_review, review_reasons, source_id, cv_path, cv_filename, created_at)
       select $1, job_id, scoring_id, requested_by, total, total_high, suggestion, facts_to_check, result, matched_skills, experience_years,
         summary, needs_review, review_reasons, id, cv_path, cv_filename, created_at
       from ${CV_SCREENINGS_TABLE} where id = $2`,
      [best.head, best.id],
      client,
    );
  }
}
