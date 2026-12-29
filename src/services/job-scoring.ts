import "server-only";
import { secondCheckLimits } from "@/config/scoring";
import { query, queryOne, transaction } from "@/lib/db";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { sameSetup, setupFromCriteria, setupProblems } from "@/lib/scoring-setup";
import { JOB_OPENINGS_TABLE } from "@/models/content";
import { JOB_SCORING_TABLE, JOB_SCREENING_CRITERIA_TABLE, JOB_SCREENING_TABLE } from "@/models/hiring";
import { USERS_TABLE } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import { queueForScoring, queueOutdated, queueUnscreened } from "@/services/cv-screening-queue";
import { jsonb } from "@/services/shared";
import type { AdminActor } from "@/types/auth";
import type { Queryable } from "@/types/db";
import type { ScoringSetup } from "@/types/models/scoring";
import type { ApprovedScoring, JobScoring, ScoringStateRow, SetupChoice } from "@/types/scoring";

/*
 * A job's scoring setup. HR writes a draft; approving it makes the next version, which is what its CVs are scored
 * with from then on. Versions are never edited, so an old score can always be explained.
 */

const ENTITY = "job_opening";

async function readState(jobId: string, client?: Queryable): Promise<ScoringStateRow | null> {
  const row = (where: string) => `(select to_jsonb(x) from (
      select s.id, s.version, s.setup, s.updated_at, s.approved_at, u.name as approved_by_name
      from ${JOB_SCORING_TABLE} s left join ${USERS_TABLE} u on u.id = s.approved_by
      where s.job_id = j.id and ${where} order by s.version desc limit 1) x)`;
  return queryOne<ScoringStateRow>(
    `select j.title, j.slug, coalesce((select enabled from ${JOB_SCREENING_TABLE} where job_id = j.id), false) as checking,
       ${row("s.version is null")} as draft, ${row("s.version is not null")} as approved, c.required_skills as required, c.preferred_skills as preferred
     from ${JOB_OPENINGS_TABLE} j
     left join lateral (select * from ${JOB_SCREENING_CRITERIA_TABLE} v where v.job_id = j.id order by v.version desc limit 1) c on true
     where j.id = $1`,
    [jobId],
    client,
  );
}

/** A stored setup with the limits it was saved without. */
const complete = (setup: ScoringSetup): ScoringSetup => ({ ...secondCheckLimits, ...setup });

const setupOf = (state: ScoringStateRow): ScoringSetup => {
  const saved = state.draft?.setup ?? state.approved?.setup;
  return saved ? complete(saved) : setupFromCriteria({ requiredSkills: state.required ?? [], preferredSkills: state.preferred ?? [] });
};

/**
 * What HR sees of a job's setup: the draft, or what is in use. A job from before setups existed starts from its
 * must-have and nice-to-have skills; nothing is saved until HR saves it.
 */
export async function getJobScoring(actor: AdminActor, jobId: string): Promise<JobScoring> {
  assertCan(actor, "jobs:view");
  const state = await readState(jobId);
  if (!state) throw new NotFoundError();
  return {
    setup: setupOf(state),
    version: state.approved?.version ?? 0,
    approvedAt: state.approved?.approved_at ? new Date(state.approved.approved_at) : null,
    approvedByName: state.approved?.approved_by_name ?? null,
    draft: state.draft !== null,
    checking: state.checking,
    fromOld: !state.draft && !state.approved && Boolean(state.required?.length || state.preferred?.length),
  };
}

/** Other jobs with a setup, to copy from: their approved one, or else their draft. */
export async function listSetupsToCopy(actor: AdminActor, jobId: string): Promise<SetupChoice[]> {
  assertCan(actor, "jobs:view");
  const rows = await query<SetupChoice>(
    `select distinct on (j.id) j.id, j.title as label, s.setup
     from ${JOB_SCORING_TABLE} s join ${JOB_OPENINGS_TABLE} j on j.id = s.job_id
     where j.id <> $1 order by j.id, s.version desc nulls last`,
    [jobId],
  );
  return rows.map((row) => ({ ...row, setup: complete(row.setup) }));
}

/** Locks the job, so two people can't approve at once. */
async function lockedState(client: Queryable, jobId: string): Promise<ScoringStateRow> {
  await query(`select id from ${JOB_OPENINGS_TABLE} where id = $1 for update`, [jobId], client);
  const state = await readState(jobId, client);
  if (!state) throw new NotFoundError();
  return state;
}

/** Keeps a setup as the job's draft, finished or not. Nobody's score changes. */
export async function saveScoringDraft(actor: AdminActor, jobId: string, setup: ScoringSetup): Promise<void> {
  assertCan(actor, "jobs:edit");
  await transaction(async (client) => {
    const state = await lockedState(client, jobId);
    await query(
      `insert into ${JOB_SCORING_TABLE} (job_id, setup, updated_by) values ($1, $2, $3)
       on conflict (job_id) where version is null do update set setup = excluded.setup, updated_by = excluded.updated_by`,
      [jobId, jsonb(setup), actor.userId],
      client,
    );
    if (!state.draft) await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: jobId, summary: `Started a draft of the scoring setup for “${state.title}”` });
  });
}

/** Drops the draft, so the setup in use shows again. */
export async function discardScoringDraft(actor: AdminActor, jobId: string): Promise<void> {
  assertCan(actor, "jobs:edit");
  await query(`delete from ${JOB_SCORING_TABLE} where job_id = $1 and version is null`, [jobId]);
}

/**
 * Puts a setup in use as the job's next version and has all its CVs scored with it. It has to be complete: 100 points,
 * each category's shared out in full. The first approval also switches automatic checking on.
 */
export async function approveScoring(actor: AdminActor, jobId: string, setup: ScoringSetup): Promise<ApprovedScoring> {
  assertCan(actor, "jobs:edit");
  const [problem] = setupProblems(setup);
  if (problem) throw new ConflictError(`This setup isn’t complete yet. ${problem.message}`);
  return transaction(async (client) => {
    const state = await lockedState(client, jobId);
    await query(`delete from ${JOB_SCORING_TABLE} where job_id = $1 and version is null`, [jobId], client);
    if (state.approved && sameSetup(complete(state.approved.setup), setup)) return { slug: state.slug, queued: 0, changed: false, checking: state.checking };
    const version = (state.approved?.version ?? 0) + 1;
    await query(
      `insert into ${JOB_SCORING_TABLE} (job_id, version, setup, updated_by, approved_by, approved_at) values ($1, $2, $3, $4, $4, now())`,
      [jobId, version, jsonb(setup), actor.userId],
      client,
    );
    const checking = state.checking || version === 1;
    if (checking) await setChecking(client, actor, jobId, true);
    const queued = checking ? await queueForScoring(client, jobId) : 0;
    await logActivity(client, actor, {
      action: "update",
      entityType: ENTITY,
      entityId: jobId,
      summary: version === 1 ? `Approved the scoring setup for “${state.title}”` : `Approved a change to the scoring setup for “${state.title}”`,
      metadata: { version, queued },
    });
    return { slug: state.slug, queued, changed: true, checking };
  });
}

const setChecking = (client: Queryable, actor: AdminActor, jobId: string, enabled: boolean) =>
  query(
    `insert into ${JOB_SCREENING_TABLE} (job_id, enabled, updated_by) values ($1, $2, $3)
     on conflict (job_id) do update set enabled = excluded.enabled, updated_by = excluded.updated_by`,
    [jobId, enabled, actor.userId],
    client,
  );

/** Switches the automatic check of a job's CVs on or off. On needs an approved setup. Returns how many CVs were queued. */
export async function setAutomaticCheck(actor: AdminActor, jobId: string, enabled: boolean): Promise<ApprovedScoring> {
  assertCan(actor, "jobs:edit");
  return transaction(async (client) => {
    const state = await lockedState(client, jobId);
    if (enabled && !state.approved) throw new ConflictError("Approve the scoring setup first. CVs are checked with it.");
    if (state.checking === enabled) return { slug: state.slug, queued: 0, changed: false, checking: enabled };
    await setChecking(client, actor, jobId, enabled);
    const queued = enabled ? (await queueUnscreened(client, jobId)) + (await queueOutdated(client, jobId)) : 0;
    await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: jobId, summary: `Switched the automatic CV check ${enabled ? "on" : "off"} for “${state.title}”` });
    return { slug: state.slug, queued, changed: true, checking: enabled };
  });
}

/** Gives a duplicated job the same setup, as a draft: its own CVs are checked once someone approves it. */
export async function copyJobScoring(client: Queryable, actor: AdminActor, fromId: string, toId: string): Promise<void> {
  const state = await readState(fromId, client);
  if (!state || (!state.draft && !state.approved && !state.required?.length && !state.preferred?.length)) return;
  await query(`insert into ${JOB_SCORING_TABLE} (job_id, setup, updated_by) values ($1, $2, $3)`, [toId, jsonb(setupOf(state)), actor.userId], client);
}
