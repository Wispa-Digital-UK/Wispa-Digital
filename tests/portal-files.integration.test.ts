import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { after, before, describe, test } from "node:test";
import sharp from "sharp";
import type { AdminActor, PortalActor } from "@/types/auth";

/*
 * Sharing a file from the portal and setting a profile photo, through the real services, database and private bucket.
 * Runs only with PORTAL_FILE_TESTS=1, against the "Sudais testing" client kept for tests. Everything it makes is named
 * QA-TEST and taken away at the end: the shared file, the staff notifications about it and the photos. The activity
 * log keeps its lines, as it does for every real change.
 */
const enabled = process.env.PORTAL_FILE_TESTS === "1";
const TEST_CLIENT = "Sudais testing";

describe("portal file sharing and profile photos", { skip: !enabled && "set PORTAL_FILE_TESTS=1 to run against the real database and bucket" }, () => {
  const started = new Date();
  const leftovers: string[] = [];
  let db: typeof import("@/lib/db");
  let storage: typeof import("@/lib/storage");
  let upload: typeof import("@/lib/signed-upload");
  let documents: typeof import("@/services/portal-documents");
  let account: typeof import("@/services/portal-account");
  let access: typeof import("@/services/portal-access");
  let files: typeof import("@/services/project-files");
  let me: PortalActor;
  let colleague: PortalActor;
  let projectId: string;
  const staff: AdminActor = { userId: randomUUID(), email: "qa-test@example.invalid", name: "QA-TEST", role: "admin", permissions: ["projects:view", "clients:view"] };

  before(async () => {
    for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
      const match = /^([A-Z_]+)=(.*)$/.exec(line);
      if (match && !(match[1] in process.env)) process.env[match[1]] = match[2].replace(/^"|"$/g, "");
    }
    db = await import("@/lib/db");
    storage = await import("@/lib/storage");
    upload = await import("@/lib/signed-upload");
    documents = await import("@/services/portal-documents");
    account = await import("@/services/portal-account");
    access = await import("@/services/portal-access");
    files = await import("@/services/project-files");

    const logins = await db.query<{ user_id: string; email: string; name: string; image: string | null; client_id: string; project_id: string }>(
      `select pu.user_id, u.email, u.name, u.image, c.id as client_id,
         (select p.id from projects p where p.client_id = c.id and p.client_visible and p.status <> 'cancelled' order by p.created_at limit 1) as project_id
       from clients c join portal_users pu on pu.client_id = c.id and pu.status = 'active' join users u on u.id = pu.user_id
       where c.name = $1 order by u.created_at limit 2`,
      [TEST_CLIENT],
    );
    assert.equal(logins.length, 2, `${TEST_CLIENT} needs two active portal logins`);
    assert.ok(logins[0].project_id, `${TEST_CLIENT} needs a project shown to the client`);
    assert.equal(logins[0].image, null, "the test login already has a photo; not touching it");
    const actor = (row: (typeof logins)[number]): PortalActor => ({
      userId: row.user_id,
      email: row.email,
      name: row.name,
      clientId: row.client_id,
      clientName: TEST_CLIENT,
      photo: null,
      permissions: ["documents"],
    });
    [me, colleague] = logins.map(actor);
    projectId = logins[0].project_id;
  });

  after(async () => {
    // A failed check before anything was made leaves nothing to clear: just let the process end.
    if (!me) return db?.getPool().end();
    await db.query(`delete from client_documents where client_id = $1 and title like 'QA-TEST%' and created_at >= $2`, [me.clientId, started]);
    await db.query(`delete from notifications where message like 'QA-TEST%' and created_at >= $1`, [started]);
    const photo = await db.queryOne<{ image: string | null }>(`select image from users where id = $1`, [me.userId]);
    if (photo?.image) {
      leftovers.push(photo.image);
      await db.query(`update users set image = null where id = $1`, [me.userId]);
    }
    if (leftovers.length) await storage.removeObjects(storage.privateBucket(), leftovers).catch(() => undefined);
    await db.getPool().end();
  });

  async function uploadShared(name: string, bytes: Uint8Array<ArrayBuffer>, type = "application/pdf") {
    const ticket = await documents.createPortalShareUpload(me, name);
    leftovers.push(ticket.path);
    await upload.putSignedUpload(ticket, new File([bytes], name, { type }));
    return { path: ticket.path, filename: name };
  }

  test("a client shares a file: it lands in their shared folder, the team is told and sees it marked as the client's", async () => {
    const file = await uploadShared("QA-TEST share.pdf", new TextEncoder().encode(`%PDF-1.4 QA-TEST ${randomUUID()}`));
    assert.ok(file.path.startsWith(`portal/${me.clientId}/shared/`));
    await documents.sharePortalDocument(me, { projectId, title: "QA-TEST shared file", file });

    const mine = (await documents.listPortalDocuments(me)).find((document) => document.title === "QA-TEST shared file");
    assert.ok(mine, "the client sees the file they shared");
    assert.equal(mine.fromClient, true);
    assert.equal(mine.mine, true);
    assert.equal(mine.sharedBy, me.name);

    const theirs = (await documents.listPortalDocuments(colleague)).find((document) => document.id === mine.id);
    assert.equal(theirs?.mine, false, "a colleague sees it but didn't share it");
    await assert.rejects(documents.removePortalDocument(colleague, mine.id), /already been removed/, "a colleague can't take it back");

    const team = (await files.listProjectDocuments(staff, projectId)).find((document) => document.id === mine.id);
    assert.equal(team?.fromClient, true, "the team sees it as From client");
    assert.equal(team?.clientVisible, true);

    const told = await db.queryOne<{ total: number; link: string }>(
      `select count(*)::int as total, max(link) as link from notifications where message like 'QA-TEST shared file%' and created_at >= $1`,
      [started],
    );
    assert.ok((told?.total ?? 0) > 0, "staff who can see projects are notified");
    assert.equal(told?.link, `/admin/projects/${projectId}?tab=files`);

    const link = await documents.getPortalDocumentUrl(me, mine.id);
    assert.ok(link, "it downloads through a signed link");

    await documents.removePortalDocument(me, mine.id);
    assert.equal((await documents.listPortalDocuments(me)).some((document) => document.id === mine.id), false, "taken back, it is gone from the list");
    assert.equal(await storage.objectInfo(storage.privateBucket(), file.path), null, "and from storage");
  });

  test("a client shares a video", async () => {
    const file = await uploadShared("QA-TEST clip.mp4", new TextEncoder().encode(`QA-TEST video ${randomUUID()}`), "video/mp4");
    await documents.sharePortalDocument(me, { projectId, title: null, file });
    const shared = (await documents.listPortalDocuments(me)).find((document) => document.title === "QA-TEST clip");
    assert.equal(shared?.mimeType, "video/mp4", "the title comes from the file name, and storage's type is kept");
    await documents.removePortalDocument(me, shared!.id);
  });

  test("a share is refused for a project that isn't the client's, and for a file outside their shared folder", async () => {
    const file = await uploadShared("QA-TEST wrong-project.pdf", new TextEncoder().encode("%PDF-1.4 QA-TEST"));
    await assert.rejects(documents.sharePortalDocument(me, { projectId: randomUUID(), title: "QA-TEST refused", file }), /Pick one of your projects/);
    const teamFolder = `portal/${me.clientId}/documents/${randomUUID()}/QA-TEST.pdf`;
    await assert.rejects(documents.sharePortalDocument(me, { projectId, title: "QA-TEST refused", file: { path: teamFolder, filename: "QA-TEST.pdf" } }), /Upload the file again/);
  });

  test("a client adds, changes and removes their photo; the team and colleagues see it, nobody else", async () => {
    const picture = await sharp({ create: { width: 640, height: 480, channels: 3, background: "#22aa66" } }).jpeg().toBuffer();
    await account.setPortalPhoto(me, new File([new Uint8Array(picture)], "QA-TEST.jpg", { type: "image/jpeg" }));
    const first = (await account.getPortalProfile(me)).photo;
    assert.match(first ?? "", new RegExp(`^/portal/photos/${me.userId}\\?v=`));

    const seen = await account.getPortalPhoto(colleague, me.userId);
    assert.equal((await sharp(seen!).metadata()).width, 256, "a colleague gets the 256 px square");
    assert.ok(await access.getClientLoginPhoto(staff, me.userId), "staff get it too");
    assert.equal(await account.getPortalPhoto({ ...colleague, clientId: randomUUID() }, me.userId), null, "another client gets nothing");

    const before = await db.queryOne<{ image: string }>(`select image from users where id = $1`, [me.userId]);
    await account.setPortalPhoto(me, new File([new Uint8Array(picture)], "QA-TEST.jpg", { type: "image/jpeg" }));
    assert.notEqual((await account.getPortalProfile(me)).photo, first, "a new photo is a new address");
    assert.equal(await storage.objectInfo(storage.privateBucket(), before!.image), null, "the old photo is deleted");

    await account.removePortalPhoto(me);
    assert.equal((await account.getPortalProfile(me)).photo, null);
  });

  test("a file that isn't a JPG, PNG or WebP photo is refused before anything is stored", async () => {
    await assert.rejects(account.setPortalPhoto(me, new File(["QA-TEST"], "QA-TEST.txt", { type: "text/plain" })), /JPG, PNG or WebP/);
    await assert.rejects(account.setPortalPhoto(me, new File(["QA-TEST not a picture"], "QA-TEST.png", { type: "image/png" })), /couldn't read that picture/);
    assert.equal((await account.getPortalProfile(me)).photo, null);
  });
});
