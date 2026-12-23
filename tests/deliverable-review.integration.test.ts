import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, describe, test } from "node:test";
import type { AdminActor, PortalActor } from "@/types/auth";

/*
 * Reviewing a deliverable from the portal with a file attached to a request for changes, through the real services,
 * database and private bucket. Runs only with REVIEW_TESTS=1, on a QA-TEST project made for the "Sudais testing"
 * client. Email is switched off (no Resend key), so nobody is emailed; the project goes at the end with its
 * deliverables, activity lines, notices and files.
 */
const enabled = process.env.REVIEW_TESTS === "1";
const TEST_CLIENT = "Sudais testing";
const PROJECT = "QA-TEST deliverable review";

describe("deliverable review with a file", { skip: !enabled && "set REVIEW_TESTS=1 to run against the real database and bucket" }, () => {
  const started = new Date();
  const leftovers: string[] = [];
  let db: typeof import("@/lib/db");
  let storage: typeof import("@/lib/storage");
  let upload: typeof import("@/lib/signed-upload");
  let portal: typeof import("@/services/portal");
  let files: typeof import("@/services/project-files");
  let client: PortalActor;
  let staff: AdminActor;
  let projectId = "";
  let deliverableId = "";

  before(async () => {
    for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
      const match = /^([A-Z_]+)=(.*)$/.exec(line);
      if (match && !(match[1] in process.env)) process.env[match[1]] = match[2].replace(/^"|"$/g, "");
    }
    // No emails from a test: without a key the services skip sending.
    delete process.env.RESEND_API_KEY;
    db = await import("@/lib/db");
    storage = await import("@/lib/storage");
    upload = await import("@/lib/signed-upload");
    portal = await import("@/services/portal");
    files = await import("@/services/project-files");

    const login = await db.queryOne<{ user_id: string; email: string; name: string; client_id: string }>(
      `select pu.user_id, u.email, u.name, c.id as client_id from clients c join portal_users pu on pu.client_id = c.id and pu.status = 'active'
       join users u on u.id = pu.user_id where c.name = $1 order by u.created_at limit 1`,
      [TEST_CLIENT],
    );
    assert.ok(login, `${TEST_CLIENT} needs an active portal login`);
    client = { userId: login.user_id, email: login.email, name: login.name, clientId: login.client_id, clientName: TEST_CLIENT, photo: null, permissions: ["approvals"] };
    const admin = await db.queryOne<{ user_id: string; email: string; name: string }>(
      `select a.user_id, u.email, u.name from admins a join users u on u.id = a.user_id where a.status = 'active' and a.role = 'admin' order by u.created_at limit 1`,
    );
    assert.ok(admin, "needs an active admin");
    staff = { userId: admin.user_id, email: admin.email, name: admin.name, role: "admin", permissions: ["projects:view", "deliverables:view", "deliverables:edit"] };
    const project = await db.queryOne<{ id: string }>(
      `insert into projects (client_id, name, status, client_visible) values ($1, $2, 'active', true) returning id`,
      [client.clientId, PROJECT],
    );
    projectId = project!.id;
    const deliverable = await db.queryOne<{ id: string }>(
      `insert into deliverables (project_id, title, status, client_visible, submitted_at) values ($1, 'QA-TEST homepage design', 'awaiting_approval', true, now()) returning id`,
      [projectId],
    );
    deliverableId = deliverable!.id;
  });

  after(async () => {
    if (projectId) {
      const paths = await db.query<{ client_file_path: string | null }>(`select client_file_path from deliverables where project_id = $1`, [projectId]);
      leftovers.push(...paths.map((row) => row.client_file_path).filter((path): path is string => Boolean(path)));
      await db.query(`delete from projects where id = $1 and name = $2`, [projectId, PROJECT]);
      await db.query(`delete from activity_log where project_id = $1 and created_at >= $2`, [projectId, started]);
    }
    await db.query(`delete from notifications where (title like '%QA-TEST%' or message like '%QA-TEST%') and created_at >= $1`, [started]);
    if (leftovers.length) await storage.removeObjects(storage.privateBucket(), leftovers).catch(() => undefined);
    await db.getPool().end();
  });

  async function attach(name: string) {
    const ticket = await portal.createChangeFileUpload(client, name);
    leftovers.push(ticket.path);
    await upload.putSignedUpload(ticket, new File([new TextEncoder().encode(`%PDF-1.4 ${name}`)], name, { type: "application/pdf" }));
    return { path: ticket.path, filename: name };
  }

  test("asking for changes keeps the client's notes and file, for them and the team, until the work comes back", async () => {
    const file = await attach("QA-TEST markup.pdf");
    assert.ok(file.path.startsWith(`portal/${client.clientId}/changes/`), "the file lands in the client's changes folder");

    await assert.rejects(
      portal.respondToDeliverable(client, deliverableId, { decision: "changes", note: "QA-TEST", file: { path: `portal/${client.clientId}/shared/x/QA-TEST.pdf`, filename: "x.pdf" } }),
      /Upload the file again/,
      "a file from another folder is refused",
    );

    await portal.respondToDeliverable(client, deliverableId, { decision: "changes", note: "QA-TEST bigger logo, please", file });
    const seen = (await portal.listPortalDeliverables(client)).find((item) => item.id === deliverableId);
    assert.equal(seen?.status, "changes_requested");
    assert.equal(seen?.clientNote, "QA-TEST bigger logo, please");
    assert.deepEqual(seen?.yourFile?.name, "QA-TEST markup.pdf", "the client sees the file they sent");

    const theirs = await portal.getPortalDeliverableFileUrl(client, deliverableId, "yours");
    assert.ok(theirs, "the client can download their file again");
    const downloaded = await fetch(theirs);
    assert.equal(downloaded.status, 200);
    assert.match(await downloaded.text(), /QA-TEST markup/);

    const team = (await files.listProjectDeliverables(staff, projectId)).find((item) => item.id === deliverableId);
    assert.equal(team?.clientFile?.name, "QA-TEST markup.pdf", "the team sees the client's file");
    assert.ok(await files.getStaffDeliverableUrl(staff, deliverableId, "client"), "and can download it");

    const stranger = { ...client, clientId: "00000000-0000-4000-8000-000000000000" };
    assert.equal(await portal.getPortalDeliverableFileUrl(stranger, deliverableId, "yours"), null, "another client can't");

    await files.updateDeliverable(staff, deliverableId, {
      title: "QA-TEST homepage design",
      description: null,
      status: "awaiting_approval",
      dueDate: null,
      internalNotes: null,
      clientVisible: true,
      file: null,
    });
    const back = (await files.listProjectDeliverables(staff, projectId)).find((item) => item.id === deliverableId);
    assert.equal(back?.clientNote, null, "sending it back for review clears the last answer");
    assert.equal(back?.clientFile, null);
    assert.equal(await storage.objectExists(storage.privateBucket(), file.path), false, "and removes the file");
  });

  test("approving signs it off with the date", async () => {
    await portal.respondToDeliverable(client, deliverableId, { decision: "approve", note: null, file: null });
    const seen = (await portal.listPortalDeliverables(client)).find((item) => item.id === deliverableId);
    assert.equal(seen?.status, "approved");
    assert.ok(seen?.approvedAt && Date.parse(seen.approvedAt) >= started.getTime(), "with when it was approved");
    await assert.rejects(portal.respondToDeliverable(client, deliverableId, { decision: "approve", note: null, file: null }), /already approved/);
  });
});
