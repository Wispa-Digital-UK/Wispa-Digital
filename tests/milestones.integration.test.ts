import assert from "node:assert/strict";
import { after, before, describe, mock, test } from "node:test";
import { testSettings } from "../scripts/lib/test-project";
import type { AdminActor, PortalActor } from "@/types/auth";

/*
 * A milestone's details, from the team's form to what the client reads: the portal's project page, the notice when
 * it is done and the progress digest (previewed, never sent). Runs only with MILESTONE_TESTS=1, on a QA-TEST project
 * made for the "Sudais testing" client. The changes are made as the first active admin (the activity log needs a real
 * user), and the project goes at the end with its milestones, its activity lines and the notices about it.
 * Needs --experimental-test-module-mocks: the digest reads site settings through Next's cache, which only works inside
 * Next, so next/cache's tags are stubbed here.
 */
const enabled = process.env.MILESTONE_TESTS === "1";
const TEST_CLIENT = "Sudais testing";
const DETAILS = "QA-TEST details: homepage and inner page designs approved,\nbrand colours and fonts agreed.";

describe("milestone details", { skip: !enabled && "set MILESTONE_TESTS=1 to run against the test project in .env.test.local" }, () => {
  const started = new Date();
  let db: typeof import("@/lib/db");
  let milestones: typeof import("@/services/milestones");
  let portal: typeof import("@/services/portal");
  let digest: typeof import("@/services/project-digest");
  let client: PortalActor;
  let projectId = "";
  let staff: AdminActor;

  before(async () => {
    Object.assign(process.env, testSettings());
    const nextCache = await import("next/cache");
    mock.module("next/cache", { namedExports: { ...nextCache, cacheTag: () => undefined, cacheLife: () => undefined } });
    db = await import("@/lib/db");
    milestones = await import("@/services/milestones");
    portal = await import("@/services/portal");
    digest = await import("@/services/project-digest");

    const login = await db.queryOne<{ user_id: string; email: string; name: string; client_id: string }>(
      `select pu.user_id, u.email, u.name, c.id as client_id from clients c join portal_users pu on pu.client_id = c.id and pu.status = 'active'
       join users u on u.id = pu.user_id where c.name = $1 order by u.created_at limit 1`,
      [TEST_CLIENT],
    );
    assert.ok(login, `${TEST_CLIENT} needs an active portal login`);
    client = { userId: login.user_id, email: login.email, name: login.name, clientId: login.client_id, clientName: TEST_CLIENT, photo: null, permissions: ["milestones"] };
    const admin = await db.queryOne<{ user_id: string; email: string; name: string }>(
      `select a.user_id, u.email, u.name from admins a join users u on u.id = a.user_id where a.status = 'active' and a.role = 'admin' order by u.created_at limit 1`,
    );
    assert.ok(admin, "needs an active admin");
    staff = { userId: admin.user_id, email: admin.email, name: admin.name, role: "admin", permissions: ["projects:view", "projects:edit"] };
    const project = await db.queryOne<{ id: string }>(
      `insert into projects (client_id, name, status, client_visible) values ($1, 'QA-TEST milestone details', 'planning', true) returning id`,
      [client.clientId],
    );
    projectId = project!.id;
  });

  after(async () => {
    if (projectId) {
      await db.query(`delete from projects where id = $1 and name = 'QA-TEST milestone details'`, [projectId]);
      await db.query(`delete from activity_log where project_id = $1 and created_at >= $2`, [projectId, started]);
    }
    await db.query(`delete from notifications where title like 'Milestone reached: QA-TEST%' and created_at >= $1`, [started]);
    await db.getPool().end();
  });

  test("the team writes what a milestone covers; the client reads it, is told it when it's done, and the digest carries it", async () => {
    await milestones.createMilestone(staff, projectId, { title: "QA-TEST design signed off", description: DETAILS, dueDate: null, clientVisible: true });
    const [made] = await milestones.listMilestones(staff, projectId);
    assert.equal(made?.description, DETAILS);

    const seen = await portal.getPortalProject(client, projectId);
    assert.equal(seen?.milestones[0]?.description, DETAILS, "the client sees the details under the title");

    await milestones.setMilestoneDone(staff, made!.id, true);
    const notice = await db.queryOne<{ message: string }>(
      `select message from notifications where user_id = $1 and title = 'Milestone reached: QA-TEST design signed off' and created_at >= $2`,
      [client.userId, started],
    );
    assert.equal(notice?.message, DETAILS, "the notice says what was finished");

    const preview = await digest.previewProgressDigest(staff, projectId);
    assert.match(preview.text, /- QA-TEST design signed off: QA-TEST details: homepage/, "the digest lists it with its details");

    await milestones.updateMilestone(staff, made!.id, { title: "QA-TEST design signed off", description: null, dueDate: null, clientVisible: true });
    assert.equal((await milestones.listMilestones(staff, projectId))[0]?.description, null, "details can be cleared");
  });

  test("a milestone takes the place of the one it is dropped on, past those on the other tab", async () => {
    for (const title of ["QA-TEST a", "QA-TEST b", "QA-TEST c"]) await milestones.createMilestone(staff, projectId, { title, description: null, dueDate: null, clientVisible: false });
    const list = async () => (await milestones.listMilestones(staff, projectId)).filter((row) => /QA-TEST [abc]$/.test(row.title));
    const names = async () => (await list()).map((row) => row.title.at(-1)).join("");
    const [a, b, c] = await list();
    await milestones.setMilestoneDone(staff, b!.id, true);
    await milestones.moveMilestone(staff, a!.id, c!.id);
    assert.equal(await names(), "bca");
    await milestones.moveMilestone(staff, a!.id, b!.id);
    assert.equal(await names(), "abc");
    await assert.rejects(milestones.moveMilestone(staff, a!.id, projectId), "only a milestone of the same project");
    await assert.rejects(milestones.moveMilestone({ ...staff, role: "editor", permissions: ["projects:view"] }, a!.id, b!.id), "needs the right to edit projects");
    for (const row of [a, b, c]) await milestones.deleteMilestone(staff, row!.id);
  });

  test("the client's project page tells the story: the steps in order, what was finished, and the card's counts", async () => {
    await milestones.createMilestone(staff, projectId, { title: "QA-TEST build the shop", description: "QA-TEST product pages and checkout.", dueDate: "2027-01-15", clientVisible: true });
    await milestones.createMilestone(staff, projectId, { title: "QA-TEST team only step", description: null, dueDate: null, clientVisible: false });

    const page = await portal.getPortalProject(client, projectId);
    assert.deepEqual(page?.milestones.map((step) => step.title), ["QA-TEST design signed off", "QA-TEST build the shop"], "the steps the client may see, in order");
    assert.ok(page?.activity.some((event) => event.kind === "milestone_done" && event.title === "QA-TEST design signed off"), "the finished step is in the activity");
    assert.equal(page?.nextMeeting, null, "meetings stay out for a login that may not see them");

    const card = (await portal.listPortalProjects(client)).find((item) => item.id === projectId);
    assert.deepEqual(card?.milestones, { done: 1, total: 2, next: { title: "QA-TEST build the shop", dueDate: "2027-01-15" } }, "the card counts the steps and names the next");

    const preview = await digest.previewProgressDigest(staff, projectId);
    assert.match(preview.text, /Next milestone: QA-TEST build the shop/, "the digest names the same next step");
    assert.doesNotMatch(preview.text, /team only/, "hidden steps stay out of the digest");

    const restricted = { ...client, permissions: [] };
    const hidden = await portal.getPortalProject(restricted, projectId);
    assert.deepEqual(hidden?.milestones, [], "a login without milestones sees no steps");
    assert.ok(!hidden?.activity.some((event) => event.kind === "milestone_done"), "nor finished steps in the activity");
    assert.equal((await portal.listPortalProjects(restricted)).find((item) => item.id === projectId)?.milestones, null, "nor counts on the card");
  });
});
