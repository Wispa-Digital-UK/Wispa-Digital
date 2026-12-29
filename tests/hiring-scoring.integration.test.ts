import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, describe, mock, test } from "node:test";
import { strFromU8, unzipSync } from "fflate";
import { aiTraineeSetup } from "@/config/scoring";
import { changeSetup } from "@/lib/scoring-setup";
import type { AdminActor } from "@/types/auth";
import type { CandidateLinks } from "@/types/hiring";
import type { CvFacts } from "@/types/models/scoring";
import { pdfOf } from "./setup/cv-files";

/*
 * A job's scoring from draft to report on a real database: approving, the worker, corrections, decisions, tabs,
 * reports and who may do what. CV files come from memory. Needs a throwaway migrated database on this machine in
 * TEST_DATABASE_URL. Any other host is refused: .env.local points at the live site's database.
 */
const url = process.env.TEST_DATABASE_URL ?? "";
const local = Boolean(url) && ["localhost", "127.0.0.1"].includes(new URL(url).hostname);

interface Person {
  id: string;
  name: string;
  readable: boolean;
  sections: [string, string][];
  facts: CvFacts;
  total: number;
  suggestion: string;
}
const { candidates } = JSON.parse(readFileSync(new URL("./fixtures/ai-trainee-workbook.json", import.meta.url), "utf8")) as { candidates: Person[] };

const wrap = (text: string) => text.match(/.{1,85}(?:\s|$)/g) ?? [text];
const files = new Map<string, Buffer>(
  candidates.map((person) => [person.id, person.readable ? pdfOf(person.sections.flatMap(([heading, text]) => [heading, ...wrap(text), " "])) : Buffer.from("%PDF-1.4 broken")]),
);

describe("a job's scoring", { skip: !local && "set TEST_DATABASE_URL to a throwaway local database" }, () => {
  let db: typeof import("@/lib/db");
  let scoring: typeof import("@/services/job-scoring");
  let worker: typeof import("@/services/cv-screening");
  let match: typeof import("@/services/cv-match");
  let filtered: typeof import("@/services/filtered-candidates");
  let applicants: typeof import("@/services/applicants");
  let reports: typeof import("@/services/hiring-reports");
  let careers: typeof import("@/services/careers");
  let interviews: typeof import("@/services/interviews");
  let preview: typeof import("@/services/scoring-preview");
  let hr: AdminActor;
  let job = "";
  const ids = new Map<string, string>();
  const id = (person: string) => ids.get(person)!;
  const only = (...permissions: AdminActor["permissions"]): AdminActor => ({ ...hr, role: "member" as AdminActor["role"], permissions });
  const status = async (person: string) => (await applicants.getApplication(hr, id(person)))?.status;
  const count = async (sql: string) => (await db.queryOne<{ n: number }>(`select count(*)::int as n from ${sql}`, [job]))!.n;

  before(async () => {
    process.env.DATABASE_URL = url;
    process.env.DIRECT_URL = url;
    const storage = await import("@/lib/storage");
    mock.module("@/lib/storage", {
      namedExports: {
        ...storage,
        objectExists: async () => true,
        downloadObject: async (_bucket: string, path: string) => {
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
    careers = await import("@/services/careers");
    interviews = await import("@/services/interviews");
    preview = await import("@/services/scoring-preview");
    const user = await db.queryOne<{ id: string; name: string; email: string }>("select id, name, email from users limit 1");
    assert.ok(user, "seed the test database first");
    hr = {
      userId: user.id,
      name: user.name,
      email: user.email,
      role: "admin",
      permissions: ["jobs:view", "jobs:edit", "applicants:view", "applicants:edit", "applicants:decide", "applicants:export"],
    };
    const made = await db.queryOne<{ id: string }>(
      `insert into job_openings (slug, title, department_id, location, employment_type, work_mode, summary, status, positions_count)
       select 'scoring-test-' || gen_random_uuid(), 'AI Trainee', id, 'Karachi', 'internship', 'on-site', 'x', 'draft', 3 from departments limit 1 returning id`,
    );
    job = made!.id;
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
    if (job) {
      await db.query("delete from job_applications where job_id = $1", [job]);
      await db.query("delete from job_openings where id = $1", [job]);
    }
    await db.getPool().end();
    mock.reset();
  });

  test("a draft changes nobody's score, and an unfinished setup can't be approved", async () => {
    await scoring.saveScoringDraft(hr, job, aiTraineeSetup);
    assert.equal((await scoring.getJobScoring(hr, job)).draft, true);
    assert.equal(await count("cv_screening_tasks where job_id = $1"), 0);
    await assert.rejects(scoring.approveScoring(hr, job, changeSetup(aiTraineeSetup, { type: "category", key: "backend", values: { points: 2 } })), /92 of 100/);
    await assert.rejects(scoring.approveScoring(only("jobs:view"), job, aiTraineeSetup), { name: "PermissionError" });
    assert.equal(await reports.getHiringReport(hr, job), null, "there is no report before that");
  });

  test("the preview counts what a setup would suggest, and saves nothing", async () => {
    const seen = await preview.previewScoring(hr, job, aiTraineeSetup);
    assert.deepEqual([seen.checked, seen.unread, seen.total], [12, 0, 12]);
    assert.equal(Object.values(seen.counts).reduce((sum, count) => sum + count, 0), 12);
    const impossible = changeSetup(aiTraineeSetup, { type: "skill", category: "programming", key: "python", values: { name: "COBOL", words: ["cobol"] } });
    assert.equal((await preview.previewScoring(hr, job, impossible)).counts.reject, 12, "a must-have nobody has");
    await assert.rejects(preview.previewScoring(only("jobs:view", "applicants:view"), job, aiTraineeSetup), { name: "PermissionError" });
    await assert.rejects(preview.previewScoring(only("jobs:edit"), job, aiTraineeSetup), { name: "PermissionError" });
    assert.equal(await count("cv_screening_tasks where job_id = $1"), 0);
    assert.equal(await count("cv_screenings where job_id = $1"), 0);
    assert.equal((await scoring.getJobScoring(hr, job)).version, 0);
  });

  test("approving puts every CV in line, and the worker scores them all", async () => {
    const optedOut = await db.queryOne<{ id: string }>("insert into job_applications (job_id, job_title, name, email, cv_path) values ($1, 'AI Trainee', 'Opted Out', 'out@example.invalid', 'APP-001') returning id", [job]);
    const approved = await scoring.approveScoring(hr, job, aiTraineeSetup);
    assert.deepEqual([approved.queued, approved.changed, approved.checking], [12, true, true]);
    const run = await worker.runScreening(30_000);
    assert.deepEqual([run.saved, run.problem], [12, null]);
    assert.equal(await count("cv_screenings where job_id = $1 and latest and total is not null"), 12);
    assert.equal(await count("job_applications where job_id = $1 and status <> 'new'"), 0, "nobody is moved by a score");
    assert.equal((await match.getCvMatch(hr, optedOut!.id))?.screenings.length, 0, "whoever opted out isn't read");
    await db.query("delete from job_applications where id = $1", [optedOut!.id]);
    const unread = await match.getCvMatch(hr, id("APP-012"));
    assert.equal(unread?.screenings[0].scored?.suggestion, candidates[11].suggestion);
    assert.equal(unread?.screenings[0].scored?.result.readable, false);
  });

  test("once HR has checked the facts, everyone has the workbook's score and suggestion", async () => {
    for (const person of candidates.filter((item) => item.readable)) {
      const scored = await match.correctFacts(hr, id(person.id), person.facts);
      assert.ok(Math.abs(scored.total - person.total) <= 0.1, `${person.id}: ${scored.total}, not ${person.total}`);
      assert.equal(scored.suggestion, person.suggestion, person.id);
    }
    await assert.rejects(match.correctFacts(only("applicants:view"), id("APP-001"), candidates[0].facts), { name: "PermissionError" });
  });

  test("corrections survive the next version of the setup", async () => {
    const changed = await scoring.approveScoring(hr, job, changeSetup(aiTraineeSetup, { type: "limits", values: { acceptFrom: 90 } }));
    assert.equal(changed.queued, 12);
    await worker.runScreening(30_000);
    const first = await match.getCvMatch(hr, id("APP-001"));
    assert.equal(first?.screenings[0].scored?.version, 2);
    assert.equal(first?.screenings[0].scored?.total, 100);
    assert.equal(first?.screenings.length, 3, "the earlier results are still there");
    const same = await scoring.approveScoring(hr, job, changeSetup(aiTraineeSetup, { type: "limits", values: { acceptFrom: 90 } }));
    assert.deepEqual([same.changed, same.queued], [false, 0]);
    await scoring.approveScoring(hr, job, aiTraineeSetup);
    await worker.runScreening(30_000);
  });

  test("the tabs hold who the suggestions say, best first", async () => {
    const tab = async (view: "accept" | "waitlist" | "over_experienced" | "reject" | "check") => (await filtered.listFilteredCandidates(hr, { job, view }, 1)).items.map((item) => item.name);
    const expected = (suggestion: string) => candidates.filter((person) => person.suggestion === suggestion).sort((a, b) => b.total - a.total).map((person) => person.name);
    for (const view of ["accept", "waitlist", "over_experienced"] as const) assert.deepEqual(await tab(view), expected(view), view);
    assert.deepEqual((await tab("reject")).toSorted(), expected("reject").toSorted());
    await match.setScreeningOverride(hr, id("APP-001"), "exclude");
    assert.ok(!(await tab("accept")).includes(candidates[0].name));
    await match.setScreeningOverride(hr, id("APP-001"), null);
  });

  test("the server asks why, whichever way someone is moved", async () => {
    await assert.rejects(applicants.setApplicationStatus(hr, id("APP-001"), "rejected"), /Say why/);
    await assert.rejects(applicants.setApplicationStatus(hr, id("APP-004"), "shortlisted"), /against the suggestion/);
    await assert.rejects(applicants.bulkSetApplicationStatus(hr, [id("APP-001"), id("APP-004")], "shortlisted"), /against the suggestion/);
    await assert.rejects(applicants.bulkSetApplicationStatus(hr, [id("APP-009")], "rejected"), /one at a time/);
    await assert.rejects(applicants.assertCanInterview(id("APP-009")), /hortlist/);
    await assert.rejects(applicants.setApplicationStatus(only("applicants:view", "applicants:edit"), id("APP-009"), "rejected", { reason: "x" }), { name: "PermissionError" });
    await assert.rejects(applicants.setApplicationStatus(only("applicants:view"), id("APP-001"), "shortlisted"), { name: "PermissionError" });
    for (const person of ["APP-001", "APP-004", "APP-009"]) assert.equal(await status(person), "new");
  });

  test("decisions are kept with who, why and what was suggested, and an undo is one more line", async () => {
    assert.equal(await applicants.bulkSetApplicationStatus(hr, [id("APP-001"), id("APP-004")], "shortlisted", { reason: "Strong projects" }), 2);
    const [followed] = await applicants.listDecisions(hr, id("APP-001"));
    const [against] = await applicants.listDecisions(hr, id("APP-004"));
    assert.deepEqual([followed.against, followed.reason], [false, null], "the shared reason is only for those it was needed for");
    assert.deepEqual([against.against, against.reason, against.suggestion, against.total, against.byName], [true, "Strong projects", "waitlist", candidates[3].total, hr.name]);

    await applicants.setApplicationStatus(hr, id("APP-009"), "rejected", { reason: "Position filled" });
    await assert.rejects(applicants.undoLastMove(hr, id("APP-009"), "shortlisted"), /can’t be undone/, "an older message's Undo");
    assert.equal(await applicants.undoLastMove(hr, id("APP-009"), "new"), "new");
    assert.deepEqual((await applicants.listDecisions(hr, id("APP-009"))).map((item) => [item.kind, item.to]), [["undo", "new"], ["move", "rejected"]]);
    await assert.rejects(applicants.undoLastMove(hr, id("APP-009")), /can’t be undone/);
    await assert.rejects(db.query("delete from application_decisions where application_id = $1", [id("APP-009")]), /can't be deleted/);
    await assert.rejects(db.query("update application_decisions set reason = 'x' where application_id = $1", [id("APP-009")]), /can't be changed/);
    assert.equal(await count("email_log e join job_applications a on a.email = e.to_email where a.job_id = $1"), 0, "nobody was written to");
  });

  test("booking from New goes by way of Shortlisted", async () => {
    await db.transaction((client) => applicants.markInterviewing(client, hr, id("APP-002")));
    assert.equal(await status("APP-002"), "interviewing");
    assert.deepEqual((await applicants.listDecisions(hr, id("APP-002"))).map((item) => item.to), ["interviewing", "shortlisted"]);
    await assert.rejects(db.transaction((client) => applicants.markInterviewing(client, hr, id("APP-010"))), /hortlist/);
  });

  test("a finished interview waits for feedback, not to be booked again or confirmed", async () => {
    const awaiting = async () => (await interviews.listAwaitingInterview(hr, {})).some((person) => person.id === id("APP-002"));
    assert.equal(await awaiting(), true, "nothing is booked");
    const held = await db.queryOne<{ id: string }>(
      `insert into interviews (application_id, job_id, title, starts_at, ends_at, time_zone, meeting_provider, location, status)
       values ($1, $2, 'First interview', now() - interval '3 hours', now() - interval '2 hours', 'Asia/Karachi', 'in_person', 'Office', 'scheduled') returning id`,
      [id("APP-002"), job],
    );
    assert.equal(await awaiting(), false, "it is over and has no feedback");
    await assert.rejects(interviews.setInterviewConfirmation({ ...hr, permissions: ["interviews:edit"] }, held!.id, "confirmed"), /Only an upcoming/);
    await db.query("insert into interview_feedback (interview_id, interviewer_id, rating, recommendation) values ($1, $2, 4, 'hire')", [held!.id, hr.userId]);
    assert.equal(await awaiting(), true, "with the feedback in, the next round can be booked");
  });

  test("going back a stage asks why on the server too", async () => {
    await assert.rejects(applicants.setApplicationStatus(hr, id("APP-002"), "shortlisted"), /takes back a stage/);
    assert.equal(await status("APP-002"), "interviewing");
  });

  test("the report and its Excel file match, and only some people may take it away", async () => {
    const report = await reports.getHiringReport(hr, job);
    assert.equal(report?.evaluation.rows.length, 12);
    assert.equal(report?.evaluation.rows[0][1], candidates[0].name);
    assert.deepEqual(report?.summary.metrics.rows.find((row) => row[0] === "In interview")?.[1], 1);
    await assert.rejects(reports.exportHiringReport(only("applicants:view", "applicants:edit", "applicants:decide"), job), { name: "PermissionError" });
    await assert.rejects(reports.getHiringReport(only("jobs:view"), job), { name: "PermissionError" });
    const { filename, file } = await reports.exportHiringReport(hr, job);
    assert.match(filename, /^scoring-test-.*\.xlsx$/);
    assert.ok(strFromU8(unzipSync(file)["xl/worksheets/sheet2.xml"]).includes(candidates[0].name));
    assert.equal(await count("activity_log where entity_id::text = $1::text and action = 'download'"), 1);
  });

  test("two to four people of one job can be compared", async () => {
    const compared = await reports.getComparison(hr, [id("APP-004"), id("APP-001")]);
    assert.deepEqual(compared?.people.map((person) => person.name), [candidates[0].name, candidates[3].name]);
    assert.equal(await reports.getComparison(hr, [id("APP-001")]), null);
  });

  test("location and links: HR's win over the CV's, and a GitHub page changes the score", async () => {
    const of = async (person: string) => (await match.getCvMatch(hr, id(person)))?.screenings[0].scored;
    const before = await of("APP-001");
    assert.equal(before?.result.facts.github, true);
    const { linkedin } = before!.result.profile;
    const save = (links: CandidateLinks, actor = hr) => match.setCandidateLinks(actor, id("APP-001"), links);
    await assert.rejects(save({ location: null, linkedin, github: null }, only("applicants:view")), { name: "PermissionError" });

    await save({ location: "Karachi", linkedin, github: before!.result.profile.github });
    assert.equal((await of("APP-001"))?.total, before?.total, "a place is never scored");
    const kept = await applicants.getApplication(hr, id("APP-001"));
    assert.deepEqual([kept?.location, kept?.linkedinUrl, kept?.githubUrl], ["Karachi", null, null]);

    await match.correctFacts(hr, id("APP-001"), { ...before!.result.facts, github: false });
    assert.deepEqual(await save({ location: "Karachi", linkedin, github: "github.com/right" }), { rescored: true });
    assert.equal((await of("APP-001"))?.total, before?.total);
    assert.deepEqual(await save({ location: "Karachi", linkedin, github: null }), { rescored: true });
    assert.equal((await of("APP-001"))?.total, before!.total - aiTraineeSetup.evidence.githubPoints);
    const report = await reports.getHiringReport(hr, job);
    const row = report!.evaluation.rows.find((cells) => cells[1] === candidates[0].name)!;
    const cell = (label: string) => row[report!.evaluation.columns.findIndex((column) => column.label === label)];
    assert.deepEqual([cell("Location"), cell("GitHub")], ["Karachi", null]);
    assert.match(String(cell("Concerns / Flags")), /No GitHub link/);
    assert.equal(await status("APP-001"), kept?.status, "nobody is moved");
  });

  test("a GitHub page given on the form counts when the CV is checked", async () => {
    await db.query("update job_openings set status = 'open' where id = $1", [job]);
    const sent = await careers.createApplication(
      { jobId: job, name: "Form Person", email: "form@example.invalid", phone: null, portfolioUrl: null, location: "Lahore", linkedinUrl: "linkedin.com/in/form", githubUrl: "github.com/form", coverLetter: null, cvPath: "form", cvFilename: "cv.pdf", answers: [], screeningNotice: true },
      { ipHash: "links-test", userAgent: null },
    );
    files.set("form", pdfOf(["Experience", "Office assistant, 2024 - 2025", ...wrap("Answered phone calls, wrote letters and kept the office files in order. ".repeat(6)), " ", "Education", "BA History, 2023", " ", "Skills", "Excel and Word"]));
    await worker.runScreening(10_000);
    const scored = (await match.getCvMatch(hr, sent))?.screenings[0].scored;
    assert.equal(scored?.result.read.github, false);
    assert.equal(scored?.result.facts.github, true);
    await db.query("delete from job_applications where id = $1", [sent]);
    await db.query("update job_openings set status = 'draft' where id = $1", [job]);
  });

  test("a storage problem isn't a rejection, and tries again", async () => {
    files.delete("APP-005");
    await match.recheckCv(hr, id("APP-005"));
    await worker.runScreening(10_000);
    const task = await db.queryOne<{ status: string }>("select status from cv_screening_tasks where application_id = $1", [id("APP-005")]);
    assert.equal(task?.status, "queued");
    assert.equal((await match.getCvMatch(hr, id("APP-005")))?.screenings[0].scored?.total, candidates[4].total);
  });

  test("erasing an applicant takes their history with them", async () => {
    await db.query("delete from job_applications where id = $1", [id("APP-009")]);
    assert.equal((await db.queryOne<{ n: number }>("select count(*)::int as n from application_decisions where application_id = $1", [id("APP-009")]))!.n, 0);
  });
});
