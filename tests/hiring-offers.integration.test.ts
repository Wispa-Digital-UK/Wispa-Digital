import assert from "node:assert/strict";
import { after, before, describe, mock, test } from "node:test";
import { aiTraineeSetup } from "@/config/scoring";
import { todayIn } from "@/lib/dates";
import { addDays } from "@/lib/interviews";
import type { AdminActor } from "@/types/auth";
import type { InterviewInput, OfferInput } from "@/types/validations";

/*
 * Stages, offers, rounds, duplicates, the Talent Pool and reminders on a real database. No email can go: there is no
 * email key here. Needs a throwaway migrated database on this machine in TEST_DATABASE_URL. Any other host is refused:
 * .env.local points at the live site's database.
 */
const url = process.env.TEST_DATABASE_URL ?? "";
const local = Boolean(url) && ["localhost", "127.0.0.1"].includes(new URL(url).hostname);

describe("from decision to hired", { skip: !local && "set TEST_DATABASE_URL to a throwaway local database" }, () => {
  let db: typeof import("@/lib/db");
  let applicants: typeof import("@/services/applicants");
  let offers: typeof import("@/services/offers");
  let interviews: typeof import("@/services/interviews");
  let duplicates: typeof import("@/services/duplicates");
  let pool: typeof import("@/services/talent-pool");
  let reminders: typeof import("@/services/hiring-reminders");
  let emails: typeof import("@/services/candidate-emails");
  let approval: typeof import("@/services/job-approval");
  let settings: typeof import("@/services/hiring-settings");
  let careers: typeof import("@/services/careers");
  let worker: typeof import("@/services/cv-screening");
  let overview: typeof import("@/services/hiring");
  let admin: AdminActor;
  let hr: AdminActor;
  let manager: AdminActor;
  let interviewer: AdminActor;
  let job = "";
  let otherJob = "";
  const users: string[] = [];
  const jobs: string[] = [];

  const user = async (name: string, role: string, permissions: AdminActor["permissions"]): Promise<AdminActor> => {
    const email = `${name.toLowerCase()}-${crypto.randomUUID()}@example.invalid`;
    const row = await db.queryOne<{ id: string }>("insert into users (name, email) values ($1, $2) returning id", [name, email]);
    users.push(row!.id);
    await db.query("insert into admins (user_id, role, status) values ($1, $2, 'active')", [row!.id, role]);
    return { userId: row!.id, name, email, role: role as AdminActor["role"], permissions };
  };
  const newJob = async (title: string, positions = 2) => {
    const row = await db.queryOne<{ id: string }>(
      `insert into job_openings (slug, title, department_id, location, employment_type, work_mode, summary, status, positions_count, recruiter_id, hiring_manager_id)
       select 'offers-test-' || gen_random_uuid(), $1, id, 'London', 'full-time', 'remote', 'x', 'open', $2, $3, $4 from departments limit 1 returning id`,
      [title, positions, hr.userId, manager.userId],
    );
    jobs.push(row!.id);
    return row!.id;
  };
  const apply = async (name: string, extra: { status?: string; email?: string; phone?: string | null; job?: string; daysAgo?: number; hash?: string } = {}) => {
    const row = await db.queryOne<{ id: string }>(
      `insert into job_applications (job_id, job_title, name, email, phone, status, created_at, status_changed_at, cv_hash, hiring_progress)
       values ($1, 'Offers test', $2, $3, $4, $5::text, now() - make_interval(days => $6), now() - make_interval(days => $6), $7, case when $5::text = 'selected' then 'selected' end) returning id`,
      [extra.job ?? job, name, extra.email ?? `${crypto.randomUUID()}@example.invalid`, extra.phone ?? null, extra.status ?? "new", extra.daysAgo ?? 0, extra.hash ?? null],
    );
    return row!.id;
  };
  const get = async (id: string) => (await applicants.getApplication(hr, id))!;
  const told = async (who: AdminActor) => (await db.query<{ title: string }>("select title from notifications where user_id = $1", [who.userId])).map((row) => row.title);
  const offer = (extra: Partial<OfferInput> = {}): OfferInput => ({ salary: 90_000, currency: "PKR", period: "month", joiningDate: null, expiresOn: addDays(todayIn(), 3), note: null, ...extra });
  const newest = async (who: AdminActor, id: string) => (await offers.getOfferPanel(who, id)).offers[0];

  before(async () => {
    process.env.DATABASE_URL = url;
    process.env.DIRECT_URL = url;
    const site = await import("@/services/site-settings");
    mock.module("@/services/site-settings", { namedExports: { ...site, getBillingSender: async () => ({ name: "Wispa", email: "hr@example.invalid" }) } });
    db = await import("@/lib/db");
    applicants = await import("@/services/applicants");
    offers = await import("@/services/offers");
    interviews = await import("@/services/interviews");
    duplicates = await import("@/services/duplicates");
    pool = await import("@/services/talent-pool");
    reminders = await import("@/services/hiring-reminders");
    emails = await import("@/services/candidate-emails");
    approval = await import("@/services/job-approval");
    settings = await import("@/services/hiring-settings");
    careers = await import("@/services/careers");
    worker = await import("@/services/cv-screening");
    overview = await import("@/services/hiring");
    const all: AdminActor["permissions"] = ["applicants:view", "applicants:edit", "applicants:decide", "jobs:view", "jobs:edit", "jobs:publish", "interviews:view", "interviews:create", "interviews:edit"];
    admin = await user("Admin", "admin", all);
    hr = await user("Hina", "hr", all);
    manager = await user("Manager", "editor", []);
    interviewer = await user("Interviewer", "editor", ["applicants:view"]);
    job = await newJob("Offers test");
    otherJob = await newJob("Another job");
  });

  after(async () => {
    await db.query("delete from hiring_settings");
    await db.query("delete from interviews where job_id = any($1::uuid[])", [jobs]);
    await db.query("delete from job_applications where job_id = any($1::uuid[])", [jobs]);
    await db.query("delete from job_openings where id = any($1::uuid[])", [jobs]);
    await db.query("delete from users where id = any($1::uuid[])", [users]);
    await db.getPool().end();
  });

  test("the server refuses a move the rule doesn't allow", async () => {
    const id = await apply("Skips Ahead");
    await assert.rejects(applicants.setApplicationStatus(hr, id, "selected"), /can’t go from New to Selected/);
    await assert.rejects(applicants.setApplicationStatus(hr, id, "talent_pool"), /can’t go from New to Talent Pool/);
    await applicants.setApplicationStatus(hr, id, "withdrawn");
    assert.equal((await get(id)).withdrawnFrom, "new");
    await assert.rejects(applicants.reopenApplication(hr, id, ""), /Say why/);
    await applicants.reopenApplication(hr, id, "They changed their mind");
    assert.equal((await get(id)).status, "new");
    const history = await applicants.listDecisions(hr, id);
    assert.equal(history.length, 2);
    await assert.rejects(db.query("update application_decisions set reason = 'x' where application_id = $1", [id]), "history can't be edited");
  });

  test("an offer goes from draft to hired, and only the right people approve it or see the salary", async () => {
    const id = await apply("Offer Person", { status: "selected" });
    await assert.rejects(offers.saveOffer(hr, id, offer({ expiresOn: addDays(todayIn(), -1) })), /has passed/);
    await offers.saveOffer(hr, id, offer());
    assert.ok((await told(manager)).includes("Approve the offer for Offer Person"));
    assert.ok(!(await told(manager)).some((title) => title.includes("90")), "no salary in a notification");

    assert.equal((await newest(hr, id)).pay?.salary, 90_000);
    assert.equal((await newest(interviewer, id)).pay, null);
    assert.equal((await offers.listOffers(manager)).find((item) => item.applicationId === id)?.pay?.salary, 90_000);

    await assert.rejects(offers.assertOfferReady(id, "Offer Person"), /isn’t approved yet/);
    await assert.rejects(emails.draftCandidateEmail(hr, id, "offer"), /isn’t approved yet/);
    await assert.rejects(offers.markOfferSent(hr, id), /Only an approved offer/);
    const version = (await newest(hr, id)).updatedAt.toISOString();
    await assert.rejects(offers.approveOffer(hr, id, version));
    await assert.rejects(offers.approveOffer(interviewer, id, version));
    await offers.saveOffer(hr, id, offer({ salary: 95_000 }));
    await assert.rejects(offers.approveOffer(manager, id, version), /changed since you opened it/);
    await offers.approveOffer(manager, id, (await offers.listOffers(manager)).find((item) => item.applicationId === id)!.updatedAt.toISOString());

    await assert.rejects(offers.markHired(hr, id), /needs an accepted offer/);
    await offers.markOfferSent(hr, id);
    await offers.answerOffer(hr, id, "accepted", null);
    await assert.rejects(offers.saveOffer(hr, id, offer()), /can’t be changed/);
    const before = (await overview.getJobNumbers(hr, job))!;
    assert.deepEqual([before.atOffer, before.hired, before.left], [1, 0, 2]);
    assert.equal((await offers.markHired(hr, id)).left, 1);
    const hired = (await overview.getJobNumbers(hr, job))!;
    assert.deepEqual([hired.atOffer, hired.hired, hired.left], [0, 1, 1]);
    await assert.rejects(applicants.setApplicationStatus(hr, id, "withdrawn"), /is hired/);
    await offers.undoHired(hr, id, "Wrong person");
    assert.equal((await overview.getJobNumbers(hr, job))!.left, 2);
    const kept = await db.query<{ summary: string; metadata: unknown }>("select summary, metadata from activity_log where entity_id = $1", [id]);
    assert.doesNotMatch(JSON.stringify(kept), /9[05][,_]?000/, "no salary in the activity log");
  });

  test("an offer past its last day has expired, and a new one needs a new yes", async () => {
    const id = await apply("Slow Answer", { status: "selected" });
    await offers.saveOffer(hr, id, offer());
    await offers.approveOffer(admin, id, (await newest(admin, id)).updatedAt.toISOString());
    await offers.markOfferSent(hr, id);
    await db.query("update offers set expires_on = current_date - 5 where application_id = $1", [id]);
    assert.equal((await newest(hr, id)).status, "expired");
    await assert.rejects(offers.answerOffer(hr, id, "accepted", null), /ran out/);
    await offers.saveOffer(hr, id, offer());
    const panel = await offers.getOfferPanel(hr, id);
    assert.deepEqual(panel.offers.map((item) => item.status), ["draft", "expired"]);
    await applicants.setApplicationStatus(hr, id, "withdrawn");
    assert.equal((await newest(hr, id)).status, "declined");
  });

  test("round 2 needs a Proceed from round 1, or a reason", async () => {
    const id = await apply("Two Rounds", { status: "shortlisted" });
    const input = (round: number, roundReason: string | null = null): InterviewInput => ({
      requestKey: crypto.randomUUID(), title: `Round ${round}`, type: "technical", round, participantIds: [interviewer.userId],
      day: addDays(todayIn(), 2 + round), time: "10:00", duration: 30, timeZone: "Europe/London", provider: "phone", meetingUrl: null, location: null,
      candidateInstructions: null, internalNotes: null, roundReason, send: false, emailSubject: null, emailBody: null,
    } as unknown as InterviewInput);
    const first = await interviews.scheduleInterview(hr, id, input(1));
    assert.equal((await get(id)).status, "interviewing");
    await assert.rejects(interviews.scheduleInterview(hr, id, input(2)), /no feedback from round 1 yet/);
    await db.query("update interviews set starts_at = now() - interval '3 days', ends_at = now() - interval '3 days' + interval '30 minutes' where id = $1", [first.id]);
    await interviews.submitFeedback(interviewer, first.id, { technical: 2.5, communication: 3, roleFit: 2, recommendation: "reject", comments: "Not yet" });
    await assert.rejects(interviews.scheduleInterview(hr, id, input(2)), /doesn’t say Proceed/);
    const second = await interviews.scheduleInterview(hr, id, input(2, "The lead wants to meet them"));
    assert.equal((await interviews.getInterview(hr, second.id))?.roundReason, "The lead wants to meet them");
    await interviews.submitFeedback(interviewer, first.id, { technical: 4.5, communication: 4, roleFit: 4, recommendation: "proceed", comments: null });
    assert.deepEqual((await interviews.listInterviewFeedback(hr, first.id))[0].ratings, { technical: 4.5, communication: 4, roleFit: 4 });
    await interviews.scheduleInterview(hr, id, input(2));
  });

  test("a no-show takes no feedback", async () => {
    const id = await apply("Never Came", { status: "interviewing" });
    const row = await db.queryOne<{ id: string }>(
      `insert into interviews (application_id, job_id, title, interview_type, round_number, starts_at, ends_at, time_zone, meeting_provider, confirmation_token, request_key)
       values ($1, $2, 'Call', 'screening', 1, now() - interval '2 hours', now() - interval '1 hour', 'Europe/London', 'phone', gen_random_uuid()::text, gen_random_uuid()) returning id`,
      [id, job],
    );
    await db.query("insert into interview_participants (interview_id, user_id) values ($1, $2)", [row!.id, interviewer.userId]);
    await interviews.markNoShow(hr, row!.id);
    await assert.rejects(interviews.submitFeedback(interviewer, row!.id, { technical: 3, communication: 3, roleFit: 3, recommendation: "proceed", comments: null }), /didn’t turn up/);
    assert.equal((await get(id)).status, "interviewing", "nobody is moved");
  });

  test("a sure match is joined by itself; a shared email with another name is only asked about", async () => {
    const email = `${crypto.randomUUID()}@example.invalid`;
    const first = await apply("Sana Malik", { email, phone: "0300 1234567" });
    const again = await apply("sana  malik", { email: email.toUpperCase(), phone: "+92 300 1234567" });
    const sibling = await apply("Omar Malik", { email });
    const join = (id: string) => db.transaction((client) => duplicates.joinIfSamePerson(client, id));
    assert.equal((await join(again))?.id, first);
    assert.equal(await join(sibling), null);
    assert.equal((await get(again)).joinedTo, first);

    const asked = async () => (await duplicates.listLookAlikes(hr)).toAsk.filter((pair) => pair.people.some((person) => [first, again, sibling].includes(person.id)));
    const [pair, ...more] = await asked();
    assert.equal(more.length, 0);
    assert.deepEqual([pair.same, pair.different], [["email"], ["name"]]);

    await duplicates.answerDifferentPeople(hr, first, sibling);
    assert.equal((await asked()).length, 0);
    await duplicates.askAgain(hr, first, sibling);
    assert.equal((await asked()).length, 1);
    await duplicates.answerSamePerson(hr, sibling, first);
    assert.equal((await get(sibling)).joinedTo, first);
    await duplicates.separate(hr, sibling);
    assert.equal((await get(sibling)).joinedTo, null);
    assert.equal((await get(sibling)).status, "new");
    assert.equal((await asked()).length, 0, "taken apart: not asked again");
  });

  test("the same person for another job keeps two applications and isn't asked about", async () => {
    const email = `${crypto.randomUUID()}@example.invalid`;
    const [one, two] = [await apply("Bilal Raza", { email }), await apply("Bilal Raza", { email, job: otherJob })];
    assert.equal(await db.transaction((client) => duplicates.joinIfSamePerson(client, two)), null);
    assert.ok(!(await duplicates.listLookAlikes(hr)).toAsk.some((pair) => pair.people.some((person) => person.id === one)));
    assert.deepEqual((await duplicates.getSamePerson(hr, one)).others.map((other) => other.id), [two]);
  });

  test("of two CVs from one person the higher score counts, and taking them apart gives each its own back", async () => {
    const third = await newJob("Scored twice");
    const setup = await db.queryOne<{ id: string }>("insert into job_scoring (job_id, version, setup, approved_at) values ($1, 1, '{}', now()) returning id", [third]);
    const [first, second] = [await apply("Two Files", { job: third, daysAgo: 1 }), await apply("Two Files", { job: third })];
    for (const [id, total, suggestion] of [[first, 61, "reject"], [second, 84, "accept"]] as const) {
      await db.query("update job_applications set cv_path = $2, cv_filename = $2 where id = $1", [id, `${total}.pdf`]);
      await db.query(
        `insert into cv_screenings (application_id, job_id, scoring_id, total, total_high, suggestion, assessments, matched_skills, summary, cv_path, cv_filename)
         values ($1, $2, $3, $4, $4, $5, '[]', '{}', 'x', $6, $6)`,
        [id, third, setup!.id, total, suggestion, `${total}.pdf`],
      );
    }
    const score = (id: string) => db.queryOne<{ total: number; file: string }>("select total::float8 as total, cv_filename as file from cv_screenings where application_id = $1 and latest", [id]);
    await duplicates.answerSamePerson(hr, first, second);
    assert.deepEqual(await score(first), { total: 84, file: "84.pdf" });
    const { files } = await duplicates.getSamePerson(hr, first);
    assert.deepEqual(files.map((file) => [file.filename, file.total, file.used]), [["61.pdf", 61, false], ["84.pdf", 84, true]]);
    const numbers = (await overview.getJobNumbers(hr, third))!;
    assert.deepEqual([numbers.files, numbers.people, numbers.accept, numbers.average], [2, 1, 1, 84]);
    await duplicates.separate(hr, second);
    assert.deepEqual([(await score(first))?.total, (await score(second))?.total], [61, 84]);
  });

  test("a paused job's CVs wait, and are checked once it reopens", async () => {
    const paused = await newJob("Paused job");
    await db.query("insert into job_screening (job_id, enabled, recommended_score) values ($1, true, 60)", [paused]);
    await db.query("insert into job_scoring (job_id, version, setup, approved_at) values ($1, 1, $2, now())", [paused, JSON.stringify(aiTraineeSetup)]);
    const id = await apply("Waits For Reopening", { job: paused });
    await db.query("update job_applications set screening_allowed = true, cv_path = 'nowhere', cv_filename = 'cv.pdf' where id = $1", [id]);
    await db.query("insert into cv_screening_tasks (application_id, job_id) values ($1, $2)", [id, paused]);
    const attempts = async () => (await db.queryOne<{ attempts: number }>("select attempts from cv_screening_tasks where application_id = $1", [id]))?.attempts;
    await careers.setJobStatus(hr, paused, "pause");
    await worker.runScreening(5000);
    assert.equal(await attempts(), 0, "not touched while paused");
    await careers.setJobStatus(hr, paused, "reopen");
    await worker.runScreening(5000);
    // There is no file storage here, so the check is tried and put off.
    assert.equal(await attempts(), 1);
  });

  test("the Talent Pool makes a new application only while the permission lasts", async () => {
    const id = await apply("Later Maybe", { status: "interviewing" });
    await applicants.setApplicationStatus(hr, id, "rejected", { reason: "Not this time" });
    await applicants.setApplicationStatus(hr, id, "talent_pool");
    assert.equal((await get(id)).rejectionReason, "Not this time");
    await assert.rejects(pool.applyAgain(hr, id, otherJob), /Ask Later Maybe/);
    await pool.setKeepUntil(hr, id, addDays(todayIn(), -1));
    await assert.rejects(pool.applyAgain(hr, id, otherJob), /permission ended/);
    await pool.setKeepUntil(hr, id, addDays(todayIn(), 90));
    const made = await pool.applyAgain(hr, id, otherJob);
    assert.deepEqual([(await get(made)).status, (await get(id)).status], ["new", "talent_pool"]);
    await assert.rejects(pool.applyAgain(hr, id, otherJob), /already has an application/);
  });

  test("late people are counted, and their recruiter is told once", async () => {
    const [late, fine] = [await apply("Waits Long", { daysAgo: 3 }), await apply("Just Applied", { daysAgo: 1 })];
    const names = async () => (await applicants.listApplications(hr, { job, late: "yes" }, 1)).items.map((item) => item.name);
    assert.ok((await names()).includes("Waits Long"));
    assert.ok(!(await names()).includes("Just Applied"));
    await reminders.remindLate();
    const heard = (await told(hr)).filter((title) => /waited too long/.test(title)).length;
    assert.equal(heard, 1);
    await reminders.remindLate();
    assert.equal((await told(hr)).filter((title) => /waited too long/.test(title)).length, heard);
    assert.deepEqual([(await get(late)).status, (await get(fine)).status], ["new", "new"], "nobody is moved");
    await settings.saveHiringSettings(hr, { limits: { review: 30, shortlisted: 2, waitlist: 14, interview: 5, offer: 3, feedback: 1 }, jobApproval: false });
    assert.ok(!(await names()).includes("Waits Long"));
  });

  test("job approval is off by default, and stops a job going live when on", async () => {
    const draft = await newJob("Needs a yes");
    await db.query("update job_openings set status = 'draft' where id = $1", [draft]);
    const check = () => db.transaction((client) => approval.assertApproved(client, draft, false));
    await check();
    const { limits } = await settings.getHiringSettings();
    await settings.saveHiringSettings(hr, { limits, jobApproval: true });
    await assert.rejects(check(), /hasn’t approved/);
    await approval.askJobApproval(hr, draft);
    await assert.rejects(approval.approveJob(hr, draft));
    await approval.approveJob(manager, draft);
    await check();
    await db.query("delete from job_openings where id = $1", [draft]);
  });

  test("a stage email goes only to someone it is true for", async () => {
    const id = await apply("Email Person", { status: "waitlist" });
    assert.ok((await emails.draftCandidateEmail(hr, id, "waitlist")).message);
    for (const key of ["talent_pool", "withdrawn", "welcome", "offer"] as const) await assert.rejects(emails.draftCandidateEmail(hr, id, key), key);
  });
});
