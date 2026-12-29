import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, describe, mock, test } from "node:test";
import { aiTraineeSetup, blankSetup } from "@/config/scoring";
import { changeSetup, newSkill } from "@/lib/scoring-setup";
import type { AdminActor } from "@/types/auth";
import type { CvFacts, ScoringSetup } from "@/types/models/scoring";
import { pdfOf } from "./setup/cv-files";

/*
 * The second check on a real database: the worker, the order, the flag and suggesting someone for another job. CV
 * files come from memory. Needs a throwaway migrated database on this machine in TEST_DATABASE_URL, with no other
 * applicants in it: everyone's CV counts towards everyone's numbers. Any other host is refused.
 */
const url = process.env.TEST_DATABASE_URL ?? "";
const local = Boolean(url) && ["localhost", "127.0.0.1"].includes(new URL(url).hostname);

interface Person {
  id: string;
  name: string;
  readable: boolean;
  sections: [string, string][];
  facts: CvFacts;
  match: number;
  rank: number;
}
interface Skill {
  name: string;
  points: number;
  words: string[];
}
const book = JSON.parse(readFileSync(new URL("./fixtures/ai-trainee-workbook.json", import.meta.url), "utf8")) as {
  candidates: Person[];
  jobs: { "JD-001": { title: string; text: string }; "JD-002": { title: string; text: string; skills: Skill[] } };
};
const { candidates } = book;
const { skills } = book.jobs["JD-002"];
const marketing: ScoringSetup = {
  // The rest as it comes, with a degree list: a setup without one can’t be approved.
  ...blankSetup,
  education: { ...blankSetup.education, relevantDegrees: ["marketing"] },
  categories: blankSetup.categories.map((category) => (category.from === "skills" ? { ...category, skills: skills.map((skill) => newSkill(skill)) } : category)),
};

const wrap = (text: string) => text.match(/.{1,85}(?:\s|$)/g) ?? [text];
const files = new Map<string, Buffer>(
  candidates.map((person) => [person.id, person.readable ? pdfOf(person.sections.flatMap(([heading, text]) => [heading, ...wrap(text), " "])) : Buffer.from("%PDF-1.4 broken")]),
);

describe("the second check", { skip: !local && "set TEST_DATABASE_URL to a throwaway local database" }, () => {
  let db: typeof import("@/lib/db");
  let scoring: typeof import("@/services/job-scoring");
  let worker: typeof import("@/services/cv-screening");
  let match: typeof import("@/services/cv-match");
  let filtered: typeof import("@/services/filtered-candidates");
  let applicants: typeof import("@/services/applicants");
  let reports: typeof import("@/services/hiring-reports");
  let hiring: typeof import("@/services/hiring");
  let pool: typeof import("@/services/talent-pool");
  let hr: AdminActor;
  let job = "";
  let other = "";
  let opened = 0;
  const ids = new Map<string, string>();
  const id = (person: string) => ids.get(person)!;
  const only = (...permissions: AdminActor["permissions"]): AdminActor => ({ ...hr, role: "member" as AdminActor["role"], permissions });
  const matches = async (of: string) =>
    new Map((await db.query<{ application_id: string; match: number }>("select application_id, match::float8 as match from cv_job_matches where job_id = $1", [of])).map((row) => [row.application_id, row.match]));
  const round = async () => (await db.queryOne<{ match_version: number }>("select match_version from cv_screening_worker"))!.match_version;
  const seen = async (person: string) => (await match.getCvMatch(hr, id(person)))!;

  before(async () => {
    process.env.DATABASE_URL = url;
    process.env.DIRECT_URL = url;
    const storage = await import("@/lib/storage");
    mock.module("@/lib/storage", {
      namedExports: {
        ...storage,
        objectExists: async () => true,
        downloadObject: async (_bucket: string, path: string) => {
          opened += 1;
          const file = files.get(path);
          if (!file) throw new Error("storage is down");
          return file;
        },
      },
    });
    db = await import("@/lib/db");
    scoring = await import("@/services/job-scoring");
    worker = await import("@/services/cv-screening");
    match = await import("@/services/cv-match");
    filtered = await import("@/services/filtered-candidates");
    applicants = await import("@/services/applicants");
    reports = await import("@/services/hiring-reports");
    hiring = await import("@/services/hiring");
    pool = await import("@/services/talent-pool");
    const user = await db.queryOne<{ id: string; name: string; email: string }>("select id, name, email from users limit 1");
    assert.ok(user, "seed the test database first");
    hr = { userId: user.id, name: user.name, email: user.email, role: "admin", permissions: ["jobs:view", "jobs:edit", "applicants:view", "applicants:edit", "applicants:decide", "applicants:export"] };
    const newJob = async ({ title, text }: { title: string; text: string }) =>
      (await db.queryOne<{ id: string }>(
        `insert into job_openings (slug, title, department_id, location, employment_type, work_mode, summary, status, positions_count)
         select 'second-check-' || gen_random_uuid(), $1, id, 'Karachi', 'internship', 'on-site', $2, 'open', 3 from departments limit 1 returning id`,
        // The workbook's job text starts with the title, which is counted from its own field here.
        [title, text.replace(`${title}. `, "")],
      ))!.id;
    job = await newJob(book.jobs["JD-001"]);
    other = await newJob(book.jobs["JD-002"]);
    for (const [index, person] of candidates.entries()) {
      const row = await db.queryOne<{ id: string }>(
        `insert into job_applications (job_id, job_title, name, email, screening_allowed, cv_path, cv_filename, created_at)
         values ($1, 'AI Trainee', $2, $3, true, $4, 'cv.pdf', now() - interval '1 day' + $5 * interval '1 minute') returning id`,
        [job, person.name, `${person.id}@example.invalid`, person.id, index],
      );
      ids.set(person.id, row!.id);
    }
  });

  after(async () => {
    await db.query("delete from job_applications where job_id = any($1::uuid[])", [[job, other]]);
    await db.query("delete from job_openings where id = any($1::uuid[])", [[job, other]]);
    await db.getPool().end();
    mock.reset();
  });

  test("the worker gives everyone the workbook's match, for both jobs", async () => {
    await scoring.approveScoring(hr, job, aiTraineeSetup);
    await scoring.approveScoring(hr, other, marketing);
    const run = await worker.runScreening(60_000);
    assert.deepEqual([run.saved, run.problem], [12, null]);
    for (const person of candidates) if (person.readable) await match.correctFacts(hr, id(person.id), person.facts);
    const [own, second] = [await matches(job), await matches(other)];
    assert.deepEqual(candidates.map((person) => own.get(id(person.id))), candidates.map((person) => person.match));
    assert.equal(second.get(id("APP-011")), 94.3);
    const saved = await db.queryOne<{ n: number; dated: boolean }>("select count(distinct version)::int as n, bool_and(checked_at is not null) as dated from cv_job_matches");
    assert.deepEqual([saved?.n, saved?.dated], [1, true], "one version for the whole round");
  });

  test("equal scores follow it in the report, the list and the applicants, so ranks are the workbook's", async () => {
    const byRank = [...candidates].sort((a, b) => a.rank - b.rank).map((person) => person.name);
    assert.deepEqual((await reports.getHiringReport(hr, job))?.evaluation.rows.map((row) => row[1]), byRank);
    assert.deepEqual((await filtered.listFilteredCandidates(hr, { job, view: "all" }, 1)).items.map((item) => item.name), byRank);
    assert.deepEqual((await applicants.listApplications(hr, { job, sort: "match" }, 1)).items.map((item) => item.name), byRank);
    assert.equal((await seen("APP-001")).next?.name, byRank[1]);
  });

  test("only APP-008 is flagged, and it changes neither the suggestion nor the stage", async () => {
    const list = await filtered.listFilteredCandidates(hr, { job, view: "all" }, 1);
    assert.deepEqual(list.items.filter((item) => item.disagrees).map((item) => item.name), ["Dummy Candidate 08"]);
    assert.deepEqual((await filtered.listFilteredCandidates(hr, { job, view: "all", disagree: "yes" }, 1)).items.map((item) => item.id), [id("APP-008")]);
    assert.equal((await hiring.getJobNumbers(hr, job))?.disagree, 1);
    assert.deepEqual([(await seen("APP-008")).disagrees, (await seen("APP-001")).disagrees], [true, false]);
    const flagged = await applicants.getApplication(hr, id("APP-008"));
    assert.deepEqual([flagged?.status, (await seen("APP-008")).screenings[0].scored?.suggestion], ["new", "reject"]);
  });

  test("the limits are the job's own settings", async () => {
    await db.query("update job_scoring set setup = jsonb_set(setup, '{rejectMatch}', '52') where job_id = $1", [job]);
    assert.equal((await seen("APP-008")).disagrees, false, "51.1 is under 52");
    await db.query("update job_scoring set setup = jsonb_set(setup - 'rejectMatch', '{acceptMatch}', '95') where job_id = $1", [job]);
    assert.deepEqual([(await seen("APP-008")).disagrees, (await seen("APP-001")).disagrees], [true, true], "a setup from before the limits uses 50; an Accept under 95 is questioned");
    await db.query("update job_scoring set setup = setup - 'acceptMatch' where job_id = $1", [job]);
    const same = await scoring.approveScoring(hr, job, aiTraineeSetup);
    assert.equal(same.changed, false, "an older setup isn't a changed one");
  });

  test("a run with nothing new reads no CV and keeps its version", async () => {
    const [version, files] = [await round(), opened];
    await worker.runScreening(30_000);
    assert.deepEqual([await round(), opened], [version, files]);
  });

  test("the marketer may fit the marketing job better, and only a person puts them forward", async () => {
    assert.deepEqual((await seen("APP-011")).betterJob, { id: other, title: "Digital Marketing Executive" });
    for (const person of ["APP-001", "APP-008", "APP-010", "APP-012"]) assert.equal((await seen(person)).betterJob, null, person);
    await assert.rejects(pool.suggestForJob(only("applicants:view", "applicants:edit"), id("APP-011"), other), { name: "PermissionError" });
    const emails = async () => (await db.queryOne<{ n: number }>("select count(*)::int as n from email_log"))!.n;
    const before = await emails();
    const made = await pool.suggestForJob(hr, id("APP-011"), other);
    const [copy, old] = [await applicants.getApplication(hr, made), await applicants.getApplication(hr, id("APP-011"))];
    assert.deepEqual([copy?.status, copy?.jobId, old?.status, old?.jobId], ["new", other, "new", job]);
    assert.equal(await emails(), before);
    assert.equal((await seen("APP-011")).betterJob, null, "they are there already");
    await assert.rejects(pool.suggestForJob(hr, id("APP-011"), other), /already has an application/);
    await worker.runScreening(30_000);
    assert.ok((await matches(other)).get(made)! > 90);
  });

  test("a changed job reads the CVs again, and a closed one keeps its last numbers", async () => {
    const version = await round();
    await scoring.approveScoring(hr, job, changeSetup(aiTraineeSetup, { type: "skill", category: "programming", key: aiTraineeSetup.categories[0].skills[0].key, values: { words: ["python", "py"] } }));
    await worker.runScreening(60_000);
    assert.equal(await round(), version + 1);
    const before = (await matches(job)).get(id("APP-001"));
    await db.query("update job_openings set status = 'closed', closed_at = now() where id = $1", [job]);
    await worker.runScreening(60_000);
    assert.equal(await round(), version + 2);
    assert.equal((await matches(job)).get(id("APP-001")), before);
    assert.equal((await seen("APP-011")).betterJob, null);
    await db.query("update job_openings set status = 'open', closed_at = null where id = $1", [job]);
    await worker.runScreening(60_000);
  });

  test("a CV that can't be opened waits a day, and doesn't hold up the others", async () => {
    const late = (await db.queryOne<{ id: string }>("insert into job_applications (job_id, job_title, name, email, screening_allowed, cv_path) values ($1, 'AI Trainee', 'Lost File', 'lost@example.invalid', true, 'missing') returning id", [job]))!.id;
    const version = await round();
    await worker.runScreening(30_000);
    assert.equal((await matches(job)).has(late), false);
    assert.equal(await round(), version, "it isn't one of the CVs compared");
    const files = opened;
    await worker.runScreening(30_000);
    assert.equal(opened, files, "not tried again at once");
    await db.query("delete from job_applications where id = $1", [late]);
  });

  test("opting out deletes the numbers at once", async () => {
    await match.setScreeningAllowed(hr, id("APP-002"), false);
    const left = await db.queryOne<{ n: number }>("select (select count(*) from cv_job_matches where application_id = $1)::int + (select count(*) from cv_skill_counts where application_id = $1)::int as n", [id("APP-002")]);
    assert.equal(left?.n, 0);
    await worker.runScreening(30_000);
    assert.equal((await matches(job)).has(id("APP-002")), false);
    assert.equal((await matches(job)).has(id("APP-001")), true);
  });
});
