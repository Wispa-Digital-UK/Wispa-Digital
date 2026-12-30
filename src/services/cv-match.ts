import "server-only";
import { candidateLinkLabels } from "@/config/hiring";
import { factLabels } from "@/config/scoring";
import { DEFAULT_SCREENING_WEIGHTS } from "@/config/screening";
import { linksOf, linkToKeep } from "@/lib/candidate-links";
import { scoreFound } from "@/lib/cv-score";
import { query, queryOne, transaction } from "@/lib/db";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { listedSql } from "@/models/archive";
import { JOB_SCORING_TABLE, JOB_SCREENING_CRITERIA_TABLE, JOB_SCREENING_TABLE } from "@/models/hiring";
import { JOB_APPLICATIONS_TABLE } from "@/models/inbox";
import { BETTER_JOB_SQL, CURRENT_SCORING_SQL, CV_FACT_CORRECTIONS_TABLE, CV_JOB_MATCHES_TABLE, CV_SCREENING_TASKS_TABLE, CV_SCREENINGS_TABLE, CV_SKILL_COUNTS_TABLE, DISAGREES_SQL, OUTDATED_SQL, secondCheckSql, toCvScreening } from "@/models/screening";
import { USERS_TABLE } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import { CORRECTIONS_SQL, saveScored } from "@/services/cv-results";
import { queueApplication } from "@/services/cv-screening-queue";
import type { AdminActor } from "@/types/auth";
import type { Queryable } from "@/types/db";
import { CANDIDATE_LINKS, type CandidateLinks, type GivenLinks } from "@/types/hiring";
import { CV_FACTS, type CvFact, type CvFacts } from "@/types/models/scoring";
import type { CurrentResultRow, Scored } from "@/types/scoring";
import type { ScreeningOverride } from "@/types/models/screening";
import type { CvMatch, CvMatchRow } from "@/types/screening";

const ENTITY = "job_application";
/** Checks kept on screen per candidate; older ones stay in the database. */
const HISTORY = 10;

/** One candidate's score: the current result, earlier ones, where a check is, HR's own say, and who to look at next. */
export async function getCvMatch(actor: AdminActor, applicationId: string): Promise<CvMatch | null> {
  assertCan(actor, "applicants:view");
  const row = await queryOne<CvMatchRow>(
    `select a.job_id, s.enabled, a.screening_allowed, s.weight_required, s.weight_experience, s.weight_preferred,
       s.weight_portfolio, s.weight_qualifications, a.screening_override, u.name as override_by_name, a.screening_override_at,
       t.status as task_status, t.error as task_error, ${CURRENT_SCORING_SQL} is not null as approved, ${OUTDATED_SQL} as outdated,
       ${DISAGREES_SQL} as disagrees, ${BETTER_JOB_SQL} as better_job,
       (select json_agg(x order by x.latest desc, x.created_at desc) from (
          select e.id, e.score, e.part_required, e.part_experience, e.part_preferred, e.part_portfolio, e.part_qualifications, e.assessments,
            e.matched_skills, e.experience_years, e.experience_summary, e.summary, e.needs_review, e.review_reasons, e.created_at, e.latest,
            c.version as criteria_version, c.min_experience_years, ru.name as requested_by_name,
            e.scoring_id, v.version as scoring_version, e.total, e.total_high, e.suggestion, e.result, v.setup
          from ${CV_SCREENINGS_TABLE} e
          left join ${JOB_SCREENING_CRITERIA_TABLE} c on c.id = e.criteria_id
          left join ${JOB_SCORING_TABLE} v on v.id = e.scoring_id
          left join ${USERS_TABLE} ru on ru.id = e.requested_by
          where e.application_id = a.id order by e.latest desc, e.created_at desc limit ${HISTORY}
        ) x) as screenings,
       (select json_build_object('id', o.id, 'name', o.name)
        from ${JOB_APPLICATIONS_TABLE} o left join ${CV_SCREENINGS_TABLE} n on n.application_id = o.id and n.latest
        where o.job_id = a.job_id and o.status = 'new' and o.id <> a.id and ${listedSql("o")}
        order by coalesce(n.total, n.score) desc nulls last, ${secondCheckSql("o")} desc nulls last, o.created_at limit 1) as next
     from ${JOB_APPLICATIONS_TABLE} a
     left join ${JOB_SCREENING_TABLE} s on s.job_id = a.job_id
     left join ${CV_SCREENINGS_TABLE} r on r.application_id = a.id and r.latest
     left join ${CV_SCREENING_TASKS_TABLE} t on t.application_id = a.id
     left join ${USERS_TABLE} u on u.id = a.screening_override_by
     where a.id = $1`,
    [applicationId],
  );
  if (!row) return null;
  const screenings = (row.screenings ?? []).map((item) => toCvScreening({ ...item, created_at: new Date(item.created_at) }));
  const weight = DEFAULT_SCREENING_WEIGHTS;
  return {
    jobId: row.job_id,
    enabled: row.enabled ?? false,
    allowed: row.screening_allowed,
    approved: row.approved,
    weights: {
      required: row.weight_required ?? weight.required,
      experience: row.weight_experience ?? weight.experience,
      preferred: row.weight_preferred ?? weight.preferred,
      portfolio: row.weight_portfolio ?? weight.portfolio,
      qualifications: row.weight_qualifications ?? weight.qualifications,
    },
    override: row.screening_override,
    overrideByName: row.override_by_name,
    overrideAt: row.screening_override_at,
    task: row.task_status ? { status: row.task_status, error: row.task_error } : null,
    screenings,
    outdated: screenings.length > 0 && row.outdated === true,
    disagrees: row.disagrees,
    betterJob: row.better_job,
    next: row.next,
  };
}

/** Someone's current score with the setup it came from; null for one without, or from before jobs had a setup. */
const currentResult = (client: Queryable, id: string) =>
  queryOne<CurrentResultRow>(
    `select r.job_id, r.scoring_id, v.setup, r.result, r.review_reasons, r.source_id
     from ${CV_SCREENINGS_TABLE} r join ${JOB_SCORING_TABLE} v on v.id = r.scoring_id
     where r.application_id = $1 and r.latest and r.result is not null`,
    [id],
    client,
  );

/** Records corrected facts with who corrected them, and saves the score they lead to. */
async function saveCorrections(client: Queryable, actor: AdminActor, id: string, row: CurrentResultRow, facts: CvFacts, changed: CvFact[], reviewReasons: string[]): Promise<Scored> {
  await query(
    `insert into ${CV_FACT_CORRECTIONS_TABLE} (application_id, fact, value, previous, corrected_by, corrected_by_name)
     select $1, c.fact, nullif(c.value, 'null'::jsonb), c.previous, $3, $4 from jsonb_to_recordset($2::jsonb) as c(fact text, value jsonb, previous jsonb)`,
    [id, JSON.stringify(changed.map((fact) => ({ fact, value: facts[fact], previous: row.result.facts[fact] }))), actor.userId, actor.name],
    client,
  );
  const kept = await queryOne<{ corrections: Partial<CvFacts> }>(`select ${CORRECTIONS_SQL} as corrections from ${JOB_APPLICATIONS_TABLE} a where a.id = $1`, [id], client);
  const scored = scoreFound(row.setup, { ...row.result, corrected: true }, kept?.corrections ?? {}, reviewReasons);
  await saveScored(client, [{ applicationId: id, jobId: row.job_id, scoringId: row.scoring_id, requestedBy: actor.userId, sourceId: row.source_id, scored }]);
  // Their other CVs for this job are checked again with the correction, so the highest score is still a fair one.
  const others = await query<{ id: string }>(
    `select a.id from ${JOB_APPLICATIONS_TABLE} a where (a.id = $1 or a.joined_to = $1) and exists (select 1 from ${JOB_APPLICATIONS_TABLE} j where j.joined_to = $1)`,
    [id],
    client,
  );
  for (const other of others) await queueApplication(client, other.id, actor.userId);
  // A check going on right now started without this correction, so it starts again.
  await query(`update ${CV_SCREENING_TASKS_TABLE} set status = 'queued' where application_id = $1 and status = 'checking'`, [id], client);
  return scored;
}

/**
 * Puts right where someone lives and their LinkedIn and GitHub. When that changes whether there is a GitHub page, the
 * score follows: it is one of the facts a job can give points for.
 */
export async function setCandidateLinks(actor: AdminActor, id: string, links: CandidateLinks): Promise<{ rescored: boolean }> {
  assertCan(actor, "applicants:edit");
  return transaction(async (client) => {
    const current = await lockApplicant(client, id);
    const given = await queryOne<GivenLinks>(
      `select location, linkedin_url as "linkedinUrl", github_url as "githubUrl", portfolio_url as "portfolioUrl" from ${JOB_APPLICATIONS_TABLE} where id = $1`,
      [id],
      client,
    );
    if (!given) throw new NotFoundError();
    const row = await currentResult(client, id);
    const shown = linksOf(given, row?.result.profile);
    const changed = CANDIDATE_LINKS.filter((link) => links[link] !== shown[link]);
    if (changed.length === 0) return { rescored: false };
    await query(
      `update ${JOB_APPLICATIONS_TABLE} set location = $2, linkedin_url = $3, github_url = $4 where id = $1`,
      [
        id,
        linkToKeep(given.location, shown.location, links.location),
        linkToKeep(given.linkedinUrl, shown.linkedin, links.linkedin),
        linkToKeep(given.githubUrl, shown.github, links.github),
      ],
      client,
    );
    const hasGithub = links.github !== null;
    const rescored = Boolean(row?.result.readable && changed.includes("github") && row.result.facts.github !== hasGithub);
    if (row && rescored) await saveCorrections(client, actor, id, row, { ...row.result.facts, github: hasGithub }, ["github"], row.review_reasons);
    await logActivity(client, actor, {
      action: "update",
      entityType: ENTITY,
      entityId: id,
      summary: `Corrected ${current.name}’s ${changed.map((link) => candidateLinkLabels[link]).join(", ")}`,
    });
    return { rescored };
  });
}

/**
 * Corrects what the check read about someone's projects, work and study, and works their score out again at once. Only
 * what changed is recorded, with who changed it; an empty field goes back to what the CV shows. Saving also says that a
 * person has read the CV. Corrections are kept when the CV is checked again.
 */
export async function correctFacts(actor: AdminActor, id: string, facts: CvFacts): Promise<Scored> {
  assertCan(actor, "applicants:edit");
  return transaction(async (client) => {
    const current = await lockApplicant(client, id);
    const row = await currentResult(client, id);
    if (!row) throw new ConflictError("This CV has no score to correct yet.");
    if (!row.result.readable) throw new ConflictError("This CV could not be read, so there is nothing to correct. Ask for a new one.");
    const changed = CV_FACTS.filter((fact) => facts[fact] !== row.result.facts[fact]);
    if (changed.length === 0 && row.review_reasons.length === 0) throw new ConflictError("Nothing was changed.");
    // Someone has read the CV now, so nothing is left to ask a person for.
    const scored = await saveCorrections(client, actor, id, row, facts, changed, []);
    await logActivity(client, actor, {
      action: "update",
      entityType: ENTITY,
      entityId: id,
      summary: changed.length ? `Corrected ${current.name}’s CV facts: ${changed.map((fact) => factLabels[fact].label.toLowerCase()).join(", ")}` : `Read ${current.name}’s CV and confirmed its facts`,
      metadata: { facts: changed, total: scored.total },
    });
    return scored;
  });
}

const lockApplicant = async (client: Queryable, id: string) => {
  const row = await queryOne<{ name: string; screening_allowed: boolean; screening_override: ScreeningOverride | null; enabled: boolean | null }>(
    `select a.name, a.screening_allowed, a.screening_override, (select s.enabled from ${JOB_SCREENING_TABLE} s where s.job_id = a.job_id) as enabled
     from ${JOB_APPLICATIONS_TABLE} a where a.id = $1 for update of a`,
    [id],
    client,
  );
  if (!row) throw new NotFoundError();
  return row;
};

/** Puts someone on the Accept tab (Recommended), or keeps them off it, whatever their score; null goes back to the score. */
export async function setScreeningOverride(actor: AdminActor, id: string, override: ScreeningOverride | null): Promise<void> {
  assertCan(actor, "applicants:edit");
  await transaction(async (client) => {
    const current = await lockApplicant(client, id);
    if (current.screening_override === override) return;
    await query(
      `update ${JOB_APPLICATIONS_TABLE} set screening_override = $2::text,
         screening_override_by = case when $2::text is null then null else $3::uuid end, screening_override_at = case when $2::text is null then null else now() end
       where id = $1`,
      [id, override, actor.userId],
      client,
    );
    await logActivity(client, actor, {
      action: "update",
      entityType: ENTITY,
      entityId: id,
      summary:
        override === "include"
          ? `Added ${current.name} to the recommended candidates`
          : override === "exclude"
            ? `Took ${current.name} out of the recommended candidates`
            : `Let ${current.name}’s CV match decide again`,
      metadata: { from: current.screening_override, to: override },
    });
  });
}

/**
 * Whether someone's CV may be checked automatically. Switching it on means HR has told them. Switching it off takes
 * their CV out of the queue and deletes its results. Returns whether the job screens CVs, so whether a score follows.
 */
export async function setScreeningAllowed(actor: AdminActor, id: string, allowed: boolean): Promise<boolean> {
  assertCan(actor, "applicants:edit");
  return transaction(async (client) => {
    const current = await lockApplicant(client, id);
    const enabled = current.enabled ?? false;
    if (current.screening_allowed === allowed) return enabled;
    // It is the person who says yes or no, so it covers every CV they sent for this job.
    const members = await query<{ id: string }>(`update ${JOB_APPLICATIONS_TABLE} set screening_allowed = $2 where id = $1 or joined_to = $1 returning id`, [id, allowed], client);
    const ids = members.map((member) => member.id);
    if (allowed) {
      for (const member of ids) await queueApplication(client, member, actor.userId);
    } else {
      for (const table of [CV_SCREENING_TASKS_TABLE, CV_SCREENINGS_TABLE, CV_SKILL_COUNTS_TABLE, CV_JOB_MATCHES_TABLE]) {
        await query(`delete from ${table} where application_id = any($1::uuid[])`, [ids], client);
      }
    }
    await logActivity(client, actor, {
      action: "update",
      entityType: ENTITY,
      entityId: id,
      summary: allowed ? `Allowed CV screening for ${current.name}, who has been told` : `Stopped CV screening for ${current.name} and deleted its results`,
    });
    return enabled;
  });
}

/** Whether a CV is no longer in the queue: there is a result, or it needs a person. */
export async function isCvChecked(actor: AdminActor, id: string): Promise<boolean> {
  assertCan(actor, "applicants:view");
  const task = await queryOne(`select 1 from ${CV_SCREENING_TASKS_TABLE} where application_id = $1 and status in ('queued', 'checking')`, [id]);
  return task === null;
}

/** Has one CV checked again, with the job's setup as it is now. The current result stays until the new one is in. */
export async function recheckCv(actor: AdminActor, id: string): Promise<void> {
  assertCan(actor, "applicants:edit");
  await transaction(async (client) => {
    const current = await lockApplicant(client, id);
    if (!current.enabled) throw new ConflictError("CV screening is switched off for this job. Switch it on in the job’s scoring setup first.");
    if (!current.screening_allowed) throw new ConflictError(`${current.name} hasn’t been told about the automatic CV check, so their CV isn’t checked.`);
    const members = await query<{ id: string }>(`select id from ${JOB_APPLICATIONS_TABLE} where id = $1 or joined_to = $1`, [id], client);
    let queued = 0;
    for (const member of members) if (await queueApplication(client, member.id, actor.userId)) queued += 1;
    if (!queued) throw new ConflictError("This CV is already being checked.");
    await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: id, summary: `Asked for ${current.name}’s CV to be checked again` });
  });
}
