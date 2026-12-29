import "server-only";
import { headlineOf } from "@/lib/cv-score";
import { query } from "@/lib/db";
import { CV_FACT_CORRECTIONS_TABLE, CV_SCREENINGS_TABLE } from "@/models/screening";
import type { Queryable } from "@/types/db";
import type { ScoredToSave } from "@/types/scoring";

/**
 * What is known of application `a` besides its CV, as one object: whether there is a GitHub page, from the form, and
 * HR's corrections over it, the newest of each fact without those taken back.
 */
export const CORRECTIONS_SQL = `(case when a.github_url is null then '{}'::jsonb else jsonb_build_object('github', a.github_url <> '') end || coalesce((select jsonb_object_agg(f.fact, f.value) from (
    select distinct on (c.fact) c.fact, c.value from ${CV_FACT_CORRECTIONS_TABLE} c where c.application_id = a.id order by c.fact, c.created_at desc
  ) f where f.value is not null), '{}'::jsonb))`;

/** Adds scored results to the history as the current ones, inside the caller's transaction. Earlier results stay. */
export async function saveScored(client: Queryable, items: ScoredToSave[]): Promise<void> {
  if (items.length === 0) return;
  const rows = items.map(({ scored: { total, high, suggestion, result, reviewReasons }, ...item }) => ({
    application_id: item.applicationId,
    job_id: item.jobId,
    scoring_id: item.scoringId,
    requested_by: item.requestedBy,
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
        summary, needs_review, review_reasons)
     select r.application_id, r.job_id, r.scoring_id, r.requested_by, r.total, r.total_high, r.suggestion, r.facts_to_check, r.result, r.matched_skills,
       r.experience_years, r.summary, cardinality(r.review_reasons) > 0, r.review_reasons
     from jsonb_to_recordset($1::jsonb) as r(application_id uuid, job_id uuid, scoring_id uuid, requested_by uuid, total numeric, total_high numeric,
       suggestion text, facts_to_check smallint, result jsonb, matched_skills text[], experience_years real, summary text, review_reasons text[])`,
    [JSON.stringify(rows)],
    client,
  );
}
