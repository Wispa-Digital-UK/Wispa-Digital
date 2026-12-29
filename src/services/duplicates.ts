import "server-only";
import { createHash } from "node:crypto";
import { query, queryOne, transaction } from "@/lib/db";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { COMING_UP_SQL } from "@/lib/interviews";
import { assertCan } from "@/lib/permissions";
import { downloadObject, privateBucket } from "@/lib/storage";
import { APPLICANT_MATCHES_TABLE, INTERVIEWS_TABLE, OFFERS_TABLE } from "@/models/hiring";
import { JOB_APPLICATIONS_TABLE } from "@/models/inbox";
import { LOOK_ALIKE_SQL, nameKeySql, phoneKeySql, samePersonSql, TO_ASK_SQL } from "@/models/people";
import { CV_SCREENINGS_TABLE } from "@/models/screening";
import { logActivity } from "@/services/activity-log";
import { refreshGroupScores } from "@/services/cv-results";
import type { AdminActor } from "@/types/auth";
import type { Queryable } from "@/types/db";
import type { LockedHead, LookAlike, LookAlikePerson, LookAlikeRow, OtherApplication, PersonFile, SamePerson } from "@/types/people";
import type { ApplicationStatus } from "@/types/models/inbox";

/*
 * The same person twice. Two applications for one job are joined: the later one points at the first with `joined_to`,
 * leaves the lists, and keeps its own CV, scores and history, so taking them apart is one change back. Applications for
 * different jobs always stay separate. Only a sure match is joined by itself; everything else is asked.
 */

const ENTITY = "job_application";

export const cvHash = (file: Buffer): string => createHash("sha256").update(file).digest("hex");

/** Remembers which file an application came with, so the same file is noticed when it comes again. Never throws. */
export async function rememberCvFile(applicationId: string): Promise<void> {
  try {
    const row = await queryOne<{ cv_path: string | null }>(`select cv_path from ${JOB_APPLICATIONS_TABLE} where id = $1 and cv_hash is null`, [applicationId]);
    if (!row?.cv_path) return;
    const hash = cvHash(await downloadObject(privateBucket(), row.cv_path));
    await query(`update ${JOB_APPLICATIONS_TABLE} set cv_hash = $2 where id = $1`, [applicationId, hash]);
  } catch (error) {
    console.error("[duplicates] could not read an application's file", { application: applicationId, error: error instanceof Error ? error.message : "unknown" });
  }
}

/**
 * Inside the caller's transaction, for an application that just came in: when the same person already applied for this
 * job and is still being looked at, it joins that application. Returns the application it joined, or null.
 */
export async function joinIfSamePerson(client: Queryable, applicationId: string): Promise<{ id: string; name: string } | null> {
  const head = await queryOne<{ id: string; name: string }>(
    `select b.id, b.name from ${JOB_APPLICATIONS_TABLE} a join ${JOB_APPLICATIONS_TABLE} b
       on b.id <> a.id and b.job_id is not distinct from a.job_id and b.joined_to is null and b.status in ('new', 'shortlisted', 'waitlist', 'interviewing')
       and ${samePersonSql("a", "b")}
     where a.id = $1 order by b.created_at limit 1 for update of b`,
    [applicationId],
    client,
  );
  if (!head) return null;
  await query(`update ${JOB_APPLICATIONS_TABLE} set joined_to = $2, joined_at = now() where id = $1`, [applicationId, head.id], client);
  return head;
}

// --- Reads -------------------------------------------------------------------------

const personSql = (alias: string) =>
  `json_build_object('id', ${alias}.id, 'name', ${alias}.name, 'email', ${alias}.email, 'phone', ${alias}.phone, 'jobTitle', ${alias}.job_title,
     'status', ${alias}.status, 'cvFilename', ${alias}.cv_filename, 'createdAt', ${alias}.created_at)`;

const LOOK_ALIKE_COLUMNS = `${personSql("a")} as first, ${personSql("b")} as second, a.job_id is not distinct from b.job_id as same_job,
  ${nameKeySql("a")} = ${nameKeySql("b")} as same_name, lower(a.email) = lower(b.email) as same_email,
  coalesce(${phoneKeySql("a")} = ${phoneKeySql("b")}, false) as same_phone, coalesce(a.cv_hash = b.cv_hash, false) as same_file,
  m.same_person, m.decided_by_name, m.decided_at`;

function toLookAlike(row: LookAlikeRow): LookAlike {
  const person = (side: LookAlikeRow["first"]): LookAlikePerson => ({ ...side, createdAt: new Date(side.createdAt) });
  const [first, second] = [person(row.first), person(row.second)].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  const details: [string, boolean, boolean][] = [
    ["name", row.same_name, true],
    ["email", row.same_email, true],
    ["phone", row.same_phone, Boolean(first.phone && second.phone)],
    ["CV file", row.same_file, false],
  ];
  return {
    people: [first, second],
    sameJob: row.same_job,
    same: details.filter(([, same]) => same).map(([label]) => label),
    different: details.filter(([, same, known]) => !same && known).map(([label]) => label),
    answer: row.same_person === null || !row.decided_at ? null : { samePerson: row.same_person, byName: row.decided_by_name ?? "", at: row.decided_at },
  };
}

/** Everyone who might be the same person, and the latest answers given, which can be asked again. */
export async function listLookAlikes(actor: AdminActor): Promise<{ toAsk: LookAlike[]; answered: LookAlike[] }> {
  assertCan(actor, "applicants:view");
  const [toAsk, answered] = await Promise.all([
    query<LookAlikeRow>(`select ${LOOK_ALIKE_COLUMNS} from ${LOOK_ALIKE_SQL} where ${TO_ASK_SQL} order by greatest(a.created_at, b.created_at) desc limit 100`),
    query<LookAlikeRow>(`select ${LOOK_ALIKE_COLUMNS} from ${LOOK_ALIKE_SQL} where m.first_id is not null order by m.decided_at desc limit 50`),
  ]);
  return { toAsk: toAsk.map(toLookAlike), answered: answered.map(toLookAlike) };
}

/** How many pairs wait for an answer. */
export async function countLookAlikes(actor: AdminActor): Promise<number> {
  assertCan(actor, "applicants:view");
  const row = await queryOne<{ total: number }>(`select count(*)::int as total from ${LOOK_ALIKE_SQL} where ${TO_ASK_SQL}`);
  return row?.total ?? 0;
}

/** What else is known of one person: every CV they sent for this job, and their applications for other jobs. */
export async function getSamePerson(actor: AdminActor, applicationId: string): Promise<SamePerson> {
  assertCan(actor, "applicants:view");
  const [files, others, ask] = await Promise.all([
    query<{ id: string; cv_filename: string | null; created_at: Date; total: number | null; used: boolean; joined: boolean }>(
      `select a.id, a.cv_filename, a.created_at, s.total::float8 as total, a.joined_to is not null as joined,
         coalesce(coalesce(src.application_id, h.application_id) = a.id, false) as used
       from ${JOB_APPLICATIONS_TABLE} a
       left join lateral (select r.total from ${CV_SCREENINGS_TABLE} r where r.application_id = a.id and r.source_id is null order by r.latest desc, r.created_at desc limit 1) s on true
       left join ${CV_SCREENINGS_TABLE} h on h.application_id = $1 and h.latest
       left join ${CV_SCREENINGS_TABLE} src on src.id = h.source_id
       where (a.id = $1 or a.joined_to = $1) and a.cv_path is not null order by a.created_at`,
      [applicationId],
    ),
    query<{ id: string; job_title: string; status: ApplicationStatus; created_at: Date }>(
      `select b.id, b.job_title, b.status, b.created_at from ${JOB_APPLICATIONS_TABLE} a
       join ${JOB_APPLICATIONS_TABLE} b on b.id <> a.id and b.joined_to is null
       left join ${APPLICANT_MATCHES_TABLE} m on m.first_id = least(a.id, b.id) and m.second_id = greatest(a.id, b.id)
       where a.id = $1 and coalesce(m.same_person, b.job_id is distinct from a.job_id and ${samePersonSql("a", "b")} or b.copied_from = a.id or a.copied_from = b.id)
       order by b.created_at desc limit 20`,
      [applicationId],
    ),
    queryOne<{ total: number }>(`select count(*)::int as total from ${LOOK_ALIKE_SQL} where ${TO_ASK_SQL} and $1 in (a.id, b.id)`, [applicationId]),
  ]);
  return {
    files: files.map((row): PersonFile => ({ applicationId: row.id, filename: row.cv_filename, createdAt: row.created_at, total: row.total, used: row.used, joined: row.joined })),
    others: others.map((row): OtherApplication => ({ id: row.id, jobTitle: row.job_title, status: row.status, createdAt: row.created_at })),
    toAsk: ask?.total ?? 0,
  };
}

// --- Answers -----------------------------------------------------------------------

const lockPair = async (client: Queryable, ids: string[]): Promise<LockedHead[]> => {
  const rows = await query<LockedHead>(
    `select a.id, a.name, a.job_id, a.job_title, a.status, a.joined_to, a.created_at,
       (exists (select 1 from ${INTERVIEWS_TABLE} i where i.application_id = a.id and ${COMING_UP_SQL})
         or exists (select 1 from ${OFFERS_TABLE} o where o.application_id = a.id and o.status in ('draft', 'approved', 'sent', 'accepted'))) as busy
     from ${JOB_APPLICATIONS_TABLE} a where a.id = any($1::uuid[]) order by a.id for update of a`,
    [ids],
    client,
  );
  if (rows.length !== 2) throw new NotFoundError();
  return rows;
};

const saveAnswer = (client: Queryable, actor: AdminActor, one: string, two: string, samePerson: boolean) =>
  query(
    `insert into ${APPLICANT_MATCHES_TABLE} (first_id, second_id, same_person, decided_by, decided_by_name)
     values (least($1::uuid, $2::uuid), greatest($1::uuid, $2::uuid), $3, $4, $5)
     on conflict (first_id, second_id) do update set same_person = excluded.same_person, decided_by = excluded.decided_by, decided_by_name = excluded.decided_by_name, decided_at = now()`,
    [one, two, samePerson, actor.userId, actor.name],
    client,
  );

/** How far an application got, for keeping the one that is furthest along. */
const FAR: Record<ApplicationStatus, number> = { withdrawn: 0, rejected: 0, talent_pool: 0, new: 1, waitlist: 2, shortlisted: 3, interviewing: 4, selected: 5 };

/**
 * Same person. For one job, the application that got less far joins the other and leaves the lists; nothing of it is
 * deleted. For different jobs both stay as they are, shown as one person's.
 */
export async function answerSamePerson(actor: AdminActor, one: string, two: string): Promise<string> {
  assertCan(actor, "applicants:edit");
  return transaction(async (client) => {
    const pair = await lockPair(client, [one, two]);
    if (pair.some((item) => item.joined_to)) throw new ConflictError("One of these is joined to another application already. Reload the page.");
    await saveAnswer(client, actor, one, two, true);
    if (pair[0].job_id !== pair[1].job_id) {
      await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: one, summary: `Said ${pair[0].name} (${pair[0].job_title}) and ${pair[1].name} (${pair[1].job_title}) are the same person` });
      return "Saved as one person. Both applications stay.";
    }
    const [keep, join] = [...pair].sort((a, b) => FAR[b.status] - FAR[a.status] || a.created_at.getTime() - b.created_at.getTime());
    if (join.busy) throw new ConflictError(`Both applications have an interview or an offer. Finish or cancel the one from ${join.name}’s later application first.`);
    await query(`update ${JOB_APPLICATIONS_TABLE} set joined_to = $2, joined_at = now() where id = $1 or joined_to = $1`, [join.id, keep.id], client);
    await refreshGroupScores(client, [keep.id]);
    for (const item of [keep, join]) {
      await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: item.id, summary: `Joined two applications from ${keep.name} for ${keep.job_title}`, metadata: { kept: keep.id, joined: join.id } });
    }
    return `Joined into one application. All files are kept, and the highest score counts.`;
  });
}

export async function answerDifferentPeople(actor: AdminActor, one: string, two: string): Promise<void> {
  assertCan(actor, "applicants:edit");
  await transaction(async (client) => {
    const pair = await lockPair(client, [one, two]);
    await saveAnswer(client, actor, one, two, false);
    await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: one, summary: `Said ${pair[0].name} and ${pair[1].name} are different people` });
  });
}

/** Takes an answer back, so the pair is asked again. */
export async function askAgain(actor: AdminActor, one: string, two: string): Promise<void> {
  assertCan(actor, "applicants:edit");
  await query(`delete from ${APPLICANT_MATCHES_TABLE} where first_id = least($1::uuid, $2::uuid) and second_id = greatest($1::uuid, $2::uuid)`, [one, two]);
}

/** Takes a joined application apart again. It comes back in the stage it had, with its own CV and score. */
export async function separate(actor: AdminActor, joinedId: string): Promise<void> {
  assertCan(actor, "applicants:edit");
  await transaction(async (client) => {
    const row = await queryOne<{ name: string; job_title: string; joined_to: string | null }>(`select name, job_title, joined_to from ${JOB_APPLICATIONS_TABLE} where id = $1 for update`, [joinedId], client);
    if (!row) throw new NotFoundError();
    if (!row.joined_to) throw new ConflictError("This application stands on its own already.");
    await query(`update ${JOB_APPLICATIONS_TABLE} set joined_to = null, joined_at = null where id = $1`, [joinedId], client);
    await saveAnswer(client, actor, joinedId, row.joined_to, false);
    await refreshGroupScores(client, [row.joined_to, joinedId]);
    for (const id of [row.joined_to, joinedId]) {
      await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: id, summary: `Took two applications for ${row.job_title} apart again`, metadata: { kept: row.joined_to, joined: joinedId } });
    }
  });
}
