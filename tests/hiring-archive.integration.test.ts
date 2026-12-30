import assert from "node:assert/strict";
import { after, before, beforeEach, describe, mock, test } from "node:test";
import { addDays } from "@/lib/interviews";
import { todayIn } from "@/lib/dates";
import type { AdminActor } from "@/types/auth";
import type { ApplicantFilters } from "@/types/hiring";

/*
 * Archiving, restoring and removing for good, on a real database. No file or email leaves this machine: storage is a
 * stand-in and there is no email key. Needs a throwaway migrated database in TEST_DATABASE_URL. Any other host is refused:
 * .env.local points at the live site's database.
 */
const url = process.env.TEST_DATABASE_URL ?? "";
const local = Boolean(url) && ["localhost", "127.0.0.1"].includes(new URL(url).hostname);

describe("archiving instead of deleting", { skip: !local && "set TEST_DATABASE_URL to a throwaway local database" }, () => {
  let db: typeof import("@/lib/db");
  let applicants: typeof import("@/services/applicants");
  let archive: typeof import("@/services/applicant-archive");
  let duplicates: typeof import("@/services/duplicates");
  let interviews: typeof import("@/services/interviews");
  let careers: typeof import("@/services/careers");
  let reports: typeof import("@/services/hiring-reports");
  let search: typeof import("@/services/search");
  let activity: typeof import("@/services/activity-log");
  let adminUsers: typeof import("@/services/admin-users");
  let overview: typeof import("@/services/hiring");
  let filtered: typeof import("@/services/filtered-candidates");
  let admin: AdminActor;
  let hr: AdminActor;
  let viewer: AdminActor;
  let interviewer: AdminActor;
  let job = "";
  let otherJob = "";
  let removedFiles: string[] = [];
  let storageDown = false;
  const users: string[] = [];
  const jobs: string[] = [];

  const user = async (name: string, role: string, permissions: AdminActor["permissions"]): Promise<AdminActor> => {
    const email = `${name.toLowerCase()}-${crypto.randomUUID()}@example.invalid`;
    const row = await db.queryOne<{ id: string }>("insert into users (name, email) values ($1, $2) returning id", [name, email]);
    users.push(row!.id);
    await db.query("insert into admins (user_id, role, status) values ($1, $2, 'active')", [row!.id, role]);
    return { userId: row!.id, name, email, role: role as AdminActor["role"], permissions };
  };
  const newJob = async (title: string) => {
    const row = await db.queryOne<{ id: string }>(
      `insert into job_openings (slug, title, department_id, location, employment_type, work_mode, summary, status)
       select 'archive-test-' || gen_random_uuid(), $1, id, 'London', 'full-time', 'remote', 'x', 'open' from departments limit 1 returning id`,
      [title],
    );
    jobs.push(row!.id);
    return row!.id;
  };
  const apply = async (name: string, extra: { status?: string; email?: string; job?: string; appliedOn?: string } = {}) => {
    const id = crypto.randomUUID();
    await db.query(
      `insert into job_applications (id, job_id, job_title, name, email, status, cv_path, cv_filename, created_at, hiring_progress)
       values ($1, $2, 'Archive test', $3, $4, $5::text, $6, 'cv.pdf', coalesce($7::timestamptz, now()), case when $5::text = 'selected' then 'selected' end)`,
      [id, extra.job ?? job, name, extra.email ?? `${id}@example.invalid`, extra.status ?? "new", `cv/${id}.pdf`, extra.appliedOn ?? null],
    );
    return id;
  };
  const interview = async (application: string, when: string, status = "scheduled") => {
    const row = await db.queryOne<{ id: string }>(
      `insert into interviews (application_id, job_id, title, interview_type, round_number, starts_at, ends_at, time_zone, meeting_provider, location, status, confirmation_token)
       select $1, job_id, 'First round', 'screening', 1, now() + $2::interval, now() + $2::interval + interval '30 minutes', 'Europe/London', 'in_person', 'Office', $3, gen_random_uuid()::text
       from job_applications where id = $1 returning id`,
      [application, when, status],
    );
    return row!.id;
  };
  const listed = async (filters: ApplicantFilters = {}) => (await applicants.listApplications(hr, { job, ...filters }, 1)).items.map((item) => item.name).sort();
  const total = async (table: string, id: string) => (await db.queryOne<{ n: number }>(`select count(*)::int as n from ${table} where application_id = $1`, [id]))!.n;

  before(async () => {
    process.env.DATABASE_URL = url;
    process.env.DIRECT_URL = url;
    const storage = await import("@/lib/storage");
    mock.module("@/lib/storage", {
      namedExports: {
        ...storage,
        removeObjects: async (_bucket: string, paths: string[]) => {
          if (storageDown) throw new Error("storage is down");
          removedFiles.push(...paths);
        },
      },
    });
    db = await import("@/lib/db");
    applicants = await import("@/services/applicants");
    archive = await import("@/services/applicant-archive");
    duplicates = await import("@/services/duplicates");
    interviews = await import("@/services/interviews");
    careers = await import("@/services/careers");
    reports = await import("@/services/hiring-reports");
    search = await import("@/services/search");
    activity = await import("@/services/activity-log");
    adminUsers = await import("@/services/admin-users");
    overview = await import("@/services/hiring");
    filtered = await import("@/services/filtered-candidates");
    const { allPermissions, defaultGrants } = await import("@/config/permissions");
    admin = await user("Admin", "admin", allPermissions);
    hr = await user("Hina", "hr", defaultGrants.hr);
    viewer = await user("Viewer", "editor", ["applicants:view", "applicants:edit"]);
    interviewer = await user("Interviewer", "editor", []);
  });

  beforeEach(async () => {
    job = await newJob("Archive test");
    otherJob = await newJob("Another job");
    removedFiles = [];
    storageDown = false;
  });

  after(async () => {
    await db.query("delete from job_applications where job_id = any($1::uuid[])", [jobs]);
    await db.query("delete from job_openings where id = any($1::uuid[])", [jobs]);
    await db.query("delete from users where id = any($1::uuid[])", [users]);
    await db.getPool().end();
  });

  test("one person is archived with everything kept, and comes back as they were", async () => {
    const id = await apply("Asma One", { status: "shortlisted" });
    await apply("Stays Listed");
    await applicants.addApplicationNote(hr, id, "Good at SQL");
    const past = await interview(id, "-3 days", "completed");
    await db.query("insert into interview_feedback (interview_id, interviewer_id, rating, recommendation, strengths) values ($1, $2, 4, 'hire', 'Clear answers')", [past, interviewer.userId]);

    assert.equal(await archive.archiveApplicants(hr, [id]), 1);
    assert.equal(await archive.archiveApplicants(hr, [id]), 0, "a second click changes nothing");
    assert.deepEqual(await listed(), ["Stays Listed"]);
    assert.deepEqual(await listed({ archived: "only" }), ["Asma One"]);
    assert.deepEqual(await listed({ archived: "all" }), ["Asma One", "Stays Listed"]);
    assert.equal((await applicants.countApplicationsByStatus(hr, { job })).all, 1);

    const kept = (await applicants.getApplication(hr, id))!;
    assert.equal(kept.status, "shortlisted");
    assert.equal(kept.cvPath, `cv/${id}.pdf`);
    assert.equal(kept.archivedByName, "Hina");
    assert.ok(kept.archivedAt);
    assert.equal((await applicants.listApplicationNotes(hr, id)).length, 1);
    assert.equal((await interviews.listInterviewFeedback(hr, past)).length, 1);
    assert.deepEqual(removedFiles, []);

    assert.equal(await archive.restoreApplicants(hr, [id]), 1);
    assert.deepEqual(await listed(), ["Asma One", "Stays Listed"]);
    const back = (await applicants.getApplication(hr, id))!;
    assert.equal(back.status, "shortlisted");
    assert.equal(back.archivedAt, null);
    const history = (await applicants.getApplicantHistory(hr, id)).map((entry) => entry.action);
    assert.ok(history.includes("archive") && history.includes("restore"));
  });

  test("several people are archived and restored together", async () => {
    const ids = [await apply("Bilal"), await apply("Careem"), await apply("Dania")];
    assert.equal(await archive.archiveApplicants(hr, ids), 3);
    assert.deepEqual(await listed(), []);
    assert.equal(await archive.restoreApplicants(hr, ids.slice(0, 2)), 2);
    assert.deepEqual(await listed(), ["Bilal", "Careem"]);
    assert.deepEqual(await listed({ archived: "only" }), ["Dania"]);
  });

  test("archived people leave the board, the interviews, the filtered list and the job's counts, but not its report", async () => {
    const id = await apply("Ehsan", { status: "interviewing" });
    await interview(id, "-2 days", "completed");
    const before = (await overview.getApplicantOverview(hr)).total;
    await archive.archiveApplicants(hr, [id]);
    const board = await applicants.listApplicationBoard(hr, { job });
    assert.equal(board.interviewing.length, 0);
    assert.ok(!(await interviews.listInterviews(hr, { view: "completed" } as never)).some((item) => item.applicationId === id));
    assert.ok(!(await interviews.listAwaitingInterview(hr, {})).some((item) => item.id === id));
    assert.ok(!(await interviews.listSchedulableCandidates(hr)).some((item) => item.value === id));
    assert.equal((await filtered.listFilteredCandidates(hr, { job, view: "all" } as never, 1)).counts.all, 0);
    assert.equal((await overview.getApplicantOverview(hr)).total, before - 1);
    assert.equal((await careers.getJob(hr, job))!.applicationCount, 0);
    const numbers = (await overview.getJobNumbers(hr, job))!;
    assert.equal(numbers.people, 1);
    assert.equal(numbers.interviewing, 0);
    assert.equal(await reports.getHiringReport(hr, job), null, "no setup here, but it reads without failing");
  });

  test("someone with an interview to come or an open offer isn't archived, nor anyone picked with them", async () => {
    const booked = await apply("Farah", { status: "interviewing" });
    await interview(booked, "2 days");
    const free = await apply("Ghazal");
    await assert.rejects(archive.archiveApplicants(hr, [booked, free]), /Cancel the interview still to come first: Farah/);
    assert.deepEqual(await listed({ archived: "only" }), []);
    const offered = await apply("Hamza", { status: "selected" });
    await db.query("insert into offers (application_id, salary, currency, period, expires_on, status, created_by) values ($1, 1000, 'PKR', 'month', $2, 'draft', $3)", [offered, addDays(todayIn(), 3), hr.userId]);
    await assert.rejects(archive.archiveApplicants(hr, [offered]), /Finish the open offer first: Hamza/);
  });

  test("someone archived can't be moved or booked until they are restored", async () => {
    const id = await apply("Iqra");
    await archive.archiveApplicants(hr, [id]);
    await assert.rejects(applicants.setApplicationStatus(hr, id, "shortlisted"), /Iqra is archived/);
    await assert.rejects(applicants.bulkSetApplicationStatus(hr, [id], "shortlisted"), /archived/);
    await assert.rejects(applicants.assertCanInterview(id), /archived/);
    await archive.restoreApplicants(hr, [id]);
    await applicants.setApplicationStatus(hr, id, "shortlisted");
  });

  test("someone archived who applies again is seen, with their earlier application beside it", async () => {
    const old = await apply("Javed Khan", { email: "javed@example.invalid" });
    await archive.archiveApplicants(hr, [old]);
    const again = await apply("Javed Khan", { email: "javed@example.invalid" });
    assert.equal(await db.transaction((client) => duplicates.joinIfSamePerson(client, again)), null);
    assert.deepEqual(await listed(), ["Javed Khan"]);
    const [other] = (await duplicates.getSamePerson(hr, again)).others;
    assert.equal(other.id, old);
    assert.equal(other.archived, true);
  });

  test("a second CV follows the application it was joined to", async () => {
    const head = await apply("Kiran", { email: "kiran@example.invalid" });
    const second = await apply("Kiran", { email: "kiran@example.invalid" });
    await db.transaction((client) => duplicates.joinIfSamePerson(client, second));
    await archive.archiveApplicants(hr, [head]);
    const state = async () => (await db.query<{ archived: boolean }>("select archived_at is not null as archived from job_applications where id = any($1::uuid[])", [[head, second]])).map((row) => row.archived);
    assert.deepEqual(await state(), [true, true]);
    await archive.restoreApplicants(hr, [head]);
    assert.deepEqual(await state(), [false, false]);
  });

  test("old CVs are found by name, email, skill, job and year, closed jobs and archived people included", async () => {
    const old = await apply("Laiba Noor", { email: "laiba@example.invalid", appliedOn: "2025-05-10T10:00:00Z", status: "rejected" });
    await db.query("insert into cv_skill_counts (application_id, cv_path, terms_key, counts) values ($1, 'x', 'x', '{\"power bi\": 3}')", [old]);
    await apply("New Person");
    await archive.archiveApplicants(hr, [old]);
    await careers.setJobStatus(hr, job, "close");
    for (const filters of [{ q: "laiba" }, { q: "laiba@example" }, { skill: "Power BI" }, { year: 2025 }] as ApplicantFilters[]) {
      assert.deepEqual(await listed({ ...filters, archived: "all" }), ["Laiba Noor"], JSON.stringify(filters));
      assert.deepEqual(await listed(filters), [], "left out unless asked for");
    }
    assert.deepEqual(await listed({ skill: "cobol", archived: "all" }), []);
    assert.ok((await applicants.listApplicationYears(hr)).includes(2025));
    assert.match((await careers.listJobOptions(hr)).find((item) => item.id === job)!.label, /\(closed\)$/);
    const hit = (await search.searchRecords(hr, "laiba noor")).find((item) => item.group === "Applicants")!;
    assert.match(hit.detail, /Archived/);
  });

  test("closing or pausing a job keeps its applicants and their CVs, and a job with applicants can't be deleted", async () => {
    const ids = [await apply("Maryam"), await apply("Nadia", { status: "rejected" })];
    await careers.setJobStatus(hr, job, "pause");
    assert.deepEqual(await listed(), ["Maryam", "Nadia"]);
    await careers.setJobStatus(hr, job, "close");
    assert.deepEqual(await listed(), ["Maryam", "Nadia"]);
    for (const id of ids) assert.equal((await applicants.getApplication(hr, id))!.cvPath, `cv/${id}.pdf`);
    await archive.archiveApplicants(hr, ids);
    await assert.rejects(careers.deleteJob(hr, job));
    assert.deepEqual(removedFiles, []);
  });

  test("only an admin removes someone for good, and only with their name", async () => {
    const id = await apply("Omar Farooq");
    for (const actor of [hr, viewer]) {
      await assert.rejects(archive.removeApplicant(actor, id, { reason: "mistake", name: "Omar Farooq" }), /Only an admin/);
    }
    await assert.rejects(archive.archiveApplicants(viewer, [id]), /permission/);
    await assert.rejects(archive.removeApplicant(admin, id, { reason: "mistake", name: "Omar" }), /isn’t the name/);
    assert.ok(await applicants.getApplication(hr, id));
    assert.deepEqual(removedFiles, []);
  });

  test("a removal takes everything of that person, in every job, and logs no details", async () => {
    // Its own word, so what another run left behind isn't counted.
    const word = `parveen${crypto.randomUUID().slice(0, 8)}`;
    const email = `${word}@example.invalid`;
    const id = await apply(`${word} Shah`, { email });
    const elsewhere = await apply(`${word} Shah`, { email, job: otherJob });
    const bystander = await apply("Qasim");
    await applicants.addApplicationNote(hr, id, "Private note");
    await applicants.setApplicationStatus(hr, id, "shortlisted");
    const past = await interview(id, "-1 days", "completed");
    await db.query("insert into email_log (kind, to_email, subject, body, status, application_id) values ('candidate', $2, 'Hello', 'x', 'sent', $1)", [id, email]);
    await db.query("insert into notifications (user_id, type, title, message, link) values ($1, 'interview', $3, 'x', $2)", [hr.userId, `/admin/hiring/interviews/${past}`, word]);

    await archive.removeApplicant(admin, id, { reason: "asked", name: `  ${word.toUpperCase()}   shah ` });

    assert.equal(await applicants.getApplication(hr, id), null);
    assert.equal(await applicants.getApplication(hr, elsewhere), null);
    assert.ok(await applicants.getApplication(hr, bystander));
    assert.deepEqual(removedFiles.sort(), [`cv/${id}.pdf`, `cv/${elsewhere}.pdf`].sort());
    for (const table of ["application_notes", "interviews", "email_log", "application_decisions"]) assert.equal(await total(table, id), 0, table);
    const left = await db.queryOne<{ n: number }>(
      "select (select count(*) from activity_log l where l::text ilike $1)::int + (select count(*) from notifications n where n::text ilike $1)::int + (select count(*) from email_log e where e::text ilike $1)::int as n",
      [`%${word}%`],
    );
    assert.equal(left!.n, 0, "no trace of the name or email");
    const [entry] = await db.query<{ actor_email: string; summary: string; created_at: Date }>("select actor_email, summary, created_at from activity_log where entity_id = $1", [id]);
    assert.equal(entry.actor_email, admin.email);
    assert.equal(entry.summary, "Removed one applicant for good. Reason: they asked us to");
    assert.ok(entry.created_at);
  });

  test("removing a mistake leaves the person's other application, and a file it shares", async () => {
    const id = await apply("Rabia", { email: "rabia@example.invalid" });
    const other = await apply("Rabia", { email: "rabia@example.invalid", job: otherJob });
    await db.query("update job_applications set cv_path = $2, copied_from = $3 where id = $1", [other, `cv/${id}.pdf`, id]);
    await archive.removeApplicant(admin, id, { reason: "mistake", name: "Rabia" });
    assert.ok(await applicants.getApplication(hr, other));
    assert.deepEqual(removedFiles, []);
  });

  test("when the file can't be deleted, nothing is removed", async () => {
    const id = await apply("Saad");
    storageDown = true;
    await assert.rejects(archive.removeApplicant(admin, id, { reason: "asked", name: "Saad" }), /nothing was removed/);
    assert.ok(await applicants.getApplication(hr, id));
    storageDown = false;
    await archive.removeApplicant(admin, id, { reason: "asked", name: "Saad" });
    assert.equal(await applicants.getApplication(hr, id), null);
  });

  test("clearing the activity log keeps candidates' history", async () => {
    const id = await apply("Tahira");
    await archive.archiveApplicants(hr, [id]);
    const [entry] = await applicants.getApplicantHistory(hr, id);
    await assert.rejects(activity.deleteActivity(admin, entry.id));
    await activity.clearActivity(admin, null);
    await activity.clearActivity(admin, "job_application");
    assert.equal((await applicants.getApplicantHistory(hr, id)).length, 1);
  });

  test("HR can't delete an interview, and an interviewer's account can't be removed with their feedback", async () => {
    const id = await apply("Usman", { status: "interviewing" });
    const past = await interview(id, "-1 days", "completed");
    await db.query("insert into interview_feedback (interview_id, interviewer_id, rating, recommendation, strengths) values ($1, $2, 3, 'hire', 'x')", [past, interviewer.userId]);
    await assert.rejects(interviews.deleteInterview(hr, past), /Only an admin/);
    await assert.rejects(adminUsers.removeAdmin(admin, interviewer.userId), /Suspend the account/);
    assert.equal((await interviews.listInterviewFeedback(hr, past)).length, 1);
  });

  test("feedback stays, with the name and its own date, when the interviewer's account is deleted from the database", async () => {
    const id = await apply("Waqas", { status: "interviewing" });
    const past = await interview(id, "-1 days", "completed");
    const leaver = await user("Zara", "editor", []);
    await db.query(
      "insert into interview_feedback (interview_id, interviewer_id, rating, recommendation, strengths, updated_at) values ($1, $2, 4, 'hire', 'Clear answers', '2026-12-01T00:00:00Z')",
      [past, leaver.userId],
    );
    await db.query("delete from users where id = $1", [leaver.userId]);
    for (const [entry] of [await interviews.listInterviewFeedback(hr, past), await interviews.listApplicantFeedback(hr, id)]) {
      assert.equal(entry.interviewerName, "Zara");
      assert.equal(entry.interviewerId, null);
      assert.equal(entry.strengths, "Clear answers");
      assert.deepEqual(entry.updatedAt, new Date("2026-12-01T00:00:00Z"));
    }
  });
});
