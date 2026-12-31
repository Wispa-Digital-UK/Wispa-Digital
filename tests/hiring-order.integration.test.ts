import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import type { AdminActor } from "@/types/auth";

/*
 * The order of the Accept tab and of the applicants table, across stages, pages and people without a score, and moving
 * someone only from the stage they were seen in. Needs a throwaway migrated database on this machine in
 * TEST_DATABASE_URL. Any other host is refused: .env.local points at the live site's database.
 */
const url = process.env.TEST_DATABASE_URL ?? "";
const local = Boolean(url) && ["localhost", "127.0.0.1"].includes(new URL(url).hostname);

describe("hiring order", { skip: !local && "set TEST_DATABASE_URL to a throwaway local database" }, () => {
  const PEOPLE = 24;
  let db: typeof import("@/lib/db");
  let filtered: typeof import("@/services/filtered-candidates");
  let applicants: typeof import("@/services/applicants");
  let actor: AdminActor;
  let job = "";

  before(async () => {
    process.env.DATABASE_URL = url;
    process.env.DIRECT_URL = url;
    db = await import("@/lib/db");
    filtered = await import("@/services/filtered-candidates");
    applicants = await import("@/services/applicants");
    const user = await db.queryOne<{ id: string; name: string; email: string }>("select id, name, email from users limit 1");
    assert.ok(user, "seed the test database first");
    actor = { userId: user.id, name: user.name, email: user.email, role: "admin", permissions: ["applicants:view", "applicants:edit"] };
    const made = await db.queryOne<{ id: string }>(
      `insert into job_openings (slug, title, department_id, location, employment_type, work_mode, summary, status)
       select 'order-test-' || gen_random_uuid(), 'Order test', id, 'London', 'full-time', 'remote', 'x', 'draft' from departments limit 1 returning id`,
    );
    job = made!.id;
    await db.query("insert into job_screening (job_id, enabled, recommended_score) values ($1, false, 60)", [job]);
    const scoring = await db.queryOne<{ id: string }>("insert into job_scoring (job_id, version, setup, approved_at) values ($1, 1, '{}', now()) returning id", [job]);
    // Scored 61 to 84, the best already shortlisted; then one person HR added without a score.
    await db.query(
      `with people as (
         insert into job_applications (job_id, job_title, name, email, status, created_at)
         select $1, 'Order test', 'Scored ' || n, n || '@example.invalid', case when n % 2 = 0 then 'shortlisted' else 'new' end, now() - n * interval '1 minute'
         from generate_series(1, ${PEOPLE}) n returning id, email
       )
       insert into cv_screenings (application_id, job_id, scoring_id, total, total_high, suggestion, assessments, matched_skills, summary)
       select id, $1, $2, 60 + split_part(email, '@', 1)::int, 60 + split_part(email, '@', 1)::int, 'accept', '[]', '{}', 'x' from people`,
      [job, scoring!.id],
    );
    await db.query("insert into job_applications (job_id, job_title, name, email, screening_override) values ($1, 'Order test', 'Unscored', 'u@example.invalid', 'include')", [job]);
  });

  after(async () => {
    if (job) {
      await db.query("delete from job_applications where job_id = $1", [job]);
      await db.query("delete from job_openings where id = $1", [job]);
    }
    await db.getPool().end();
  });

  const best = Array.from({ length: PEOPLE }, (_, index) => `Scored ${PEOPLE - index}`);

  test("The Accept tab: highest score first whatever the stage, no score last, the same across pages", async () => {
    const names: string[] = [];
    for (let page = 1; names.length <= PEOPLE; page += 1) {
      const { items, total } = await filtered.listFilteredCandidates(actor, { job, view: "accept" }, page);
      assert.equal(total, PEOPLE + 1);
      assert.ok(items.length, "a page is missing people");
      names.push(...items.map((item) => item.name));
    }
    assert.deepEqual(names, [...best, "Unscored"]);
  });

  test("shortlisting someone doesn't move them", async () => {
    const order = async () => (await filtered.listFilteredCandidates(actor, { job, view: "accept" }, 1)).items.map((item) => item.name);
    const before = await order();
    const { items } = await filtered.listFilteredCandidates(actor, { job, view: "accept" }, 1);
    const someone = items.find((item) => item.status === "new")!;
    await applicants.setApplicationStatus(actor, someone.id, "shortlisted", { from: "new" });
    assert.deepEqual(await order(), before);
    await assert.rejects(applicants.setApplicationStatus(actor, someone.id, "interviewing", { from: "new" }), /is in Shortlisted now/);
    await assert.rejects(applicants.setApplicationStatus(actor, someone.id, "new", { from: "shortlisted" }), /moves back/);
    await applicants.setApplicationStatus(actor, someone.id, "new", { from: "shortlisted", reason: "Moved there by mistake" });
    assert.equal((await applicants.getApplication(actor, someone.id))?.status, "new");
  });

  test("the applicants table sorts by CV match both ways, no score last, and by newest otherwise", async () => {
    const all = async (sort?: "match" | "match-low" | "newest") => {
      const pages = await Promise.all([1, 2].map((page) => applicants.listApplications(actor, { job, sort }, page)));
      return pages.flatMap((page) => page.items.map((item) => item.name));
    };
    assert.deepEqual(await all("match"), [...best, "Unscored"]);
    assert.deepEqual(await all("match-low"), [...[...best].reverse(), "Unscored"]);
    assert.equal((await all())[0], "Unscored");
    assert.deepEqual(await all("newest"), await all());
  });
});
