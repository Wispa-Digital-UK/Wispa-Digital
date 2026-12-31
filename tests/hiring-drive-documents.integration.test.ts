import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { after, before, beforeEach, describe, mock, test } from "node:test";
import type { AdminActor } from "@/types/auth";
import type { DocumentVisibility } from "@/types/models/hiring";
import { FakeGoogle, type FakeAccount } from "./setup/fake-drive";

/*
 * HR documents in the Google Drive backup, on a real database, with stand-ins for Google and storage. Needs a throwaway
 * migrated database in TEST_DATABASE_URL, which this empties of HR documents. Any other host is refused.
 */
const url = process.env.TEST_DATABASE_URL ?? "";
const local = Boolean(url) && ["localhost", "127.0.0.1"].includes(new URL(url).hostname);
const A = "docs-a@example.invalid";
const MINUTE = 60_000;
const NAME = "20270109000000_drive_documents.sql";

describe("HR documents in the Google Drive backup", { skip: !local && "set TEST_DATABASE_URL to a throwaway local database" }, () => {
  let db: typeof import("@/lib/db");
  let backup: typeof import("@/services/drive-backup");
  let status: typeof import("@/services/drive-status");
  let removal: typeof import("@/services/drive-removal");
  let documents: typeof import("@/services/hr-documents");
  let connections: typeof import("@/services/drive-connections");
  let google: FakeGoogle;
  let drive: FakeAccount;
  let admin: AdminActor;
  let hr: AdminActor;
  let policies = "";
  let records = "";
  const stored = new Map<string, Buffer>();
  const users: string[] = [];
  const key = randomBytes(32);

  const id = async (sql: string, params: unknown[]) => (await db.queryOne<{ id: string }>(sql, params))!.id;
  const user = async (name: string, role: AdminActor["role"], permissions: AdminActor["permissions"]): Promise<AdminActor> => {
    const email = `${crypto.randomUUID()}@example.invalid`;
    const userId = await id("insert into users (name, email) values ($1, $2) returning id", [name, email]);
    users.push(userId);
    await db.query("insert into admins (user_id, role, status) values ($1, $2, 'active')", [userId, role]);
    return { userId, name, email, role, permissions };
  };
  const folder = (name: string, parent: string | null = null, visibility: DocumentVisibility = "hr_only") =>
    id("insert into hr_document_folders (name, parent_id, visibility) values ($1, $2, $3) returning id", [name, parent, visibility]);
  const put = (text: string) => {
    const path = `hr/${crypto.randomUUID()}/file.pdf`;
    stored.set(path, Buffer.from(text));
    return path;
  };
  const file = (name: string, where: string, visibility: DocumentVisibility = "hr_only") =>
    id("insert into hr_documents (folder_id, storage_path, filename, mime_type, size_bytes, visibility) values ($1, $2, $3, 'application/pdf', 5, $4) returning id", [where, put(`${name} one`), name, visibility]);
  const details = (filename: string, visibility: DocumentVisibility = "hr_only") => ({ filename, visibility, tags: [], applicationId: undefined, jobId: undefined }) as never;
  const run = (budget = 5 * MINUTE) => backup.runDriveBackup("daily", budget);
  const soon = () => backup.continueDriveBackup(5 * MINUTE);
  const tree = () => google.tree(drive).filter((path) => path.startsWith("Wispa HR Documents"));
  const empty = async () => {
    for (const table of ["drive_runs", "drive_files", "drive_documents", "drive_copies", "drive_folders", "drive_accounts", "hr_documents", "hr_document_folders", "job_applications", "notifications"]) await db.query(`delete from ${table}`);
  };

  before(async () => {
    Object.assign(process.env, { DATABASE_URL: url, DIRECT_URL: url, GOOGLE_DRIVE_CLIENT_ID: "test", GOOGLE_DRIVE_CLIENT_SECRET: "test", DRIVE_TOKEN_KEY: key.toString("base64") });
    const storage = await import("@/lib/storage");
    mock.module("@/lib/storage", {
      namedExports: {
        ...storage,
        downloadObject: async (_bucket: string, path: string) => {
          const body = stored.get(path);
          if (!body) throw new Error("not there");
          return body;
        },
        removeObjects: async (_bucket: string, paths: string[]) => paths.forEach((path) => stored.delete(path)),
      },
    });
    mock.module("@/lib/wait", { namedExports: { wait: async () => {} } });
    mock.module("@/lib/drive-place", { namedExports: { drivePlace: () => "live" } });
    db = await import("@/lib/db");
    backup = await import("@/services/drive-backup");
    status = await import("@/services/drive-status");
    removal = await import("@/services/drive-removal");
    documents = await import("@/services/hr-documents");
    connections = await import("@/services/drive-connections");
    const { allPermissions, defaultGrants } = await import("@/config/permissions");
    admin = await user("Admin", "admin", allPermissions);
    hr = await user("Hina", "hr", defaultGrants.hr);
  });

  beforeEach(async () => {
    google?.uninstall();
    await empty();
    stored.clear();
    google = new FakeGoogle();
    google.install();
    drive = google.add(A);
    policies = await folder("Company Policies");
    records = await folder("Employee Records");
    assert.equal(await connections.finishConnecting(admin, `code:${A}`, null), "connected");
  });

  after(async () => {
    google.uninstall();
    await empty();
    await db.query("delete from users where id = any($1::uuid[])", [users]);
    await db.getPool().end();
  });

  test("every document goes to its own folder once, apart from the CVs", async () => {
    const inside = await folder("2026", policies);
    await file("Leave policy.pdf", inside);
    await file("Leave policy.pdf", inside);
    await file("Ali: contract.PDF", records);
    const first = await run();
    assert.deepEqual([first.ok, first.copied, first.waiting], [true, 3, 0]);
    const wanted = ["Wispa HR Documents/Company Policies/2026/Leave policy (2).pdf", "Wispa HR Documents/Company Policies/2026/Leave policy.pdf", "Wispa HR Documents/Employee Records/Ali contract.PDF"];
    assert.deepEqual(tree(), wanted);
    const files = drive.files.size;
    assert.equal((await run()).copied, 0);
    assert.equal(drive.files.size, files);
    assert.equal((await soon()).state, "off", "nothing left to do");
    const seen = await status.getDriveStatus(hr);
    assert.deepEqual(seen.documents, { copied: 3, waiting: 0 });
    assert.match(seen.accounts[0].documentsUrl!, /drive\/folders\//);
  });

  test("no document, no folder for them", async () => {
    await run();
    assert.ok(![...drive.files.values()].some((item) => item.name.startsWith("Wispa HR Documents")));
  });

  test("admin-only files are kept apart, by the file or by any folder above it", async () => {
    const pay = await folder("Pay", records, "admin_only");
    const deep = await folder("March", pay);
    await file("Slip.pdf", deep);
    await file("Warning.pdf", records, "admin_only");
    await file("Open.pdf", records);
    await run();
    assert.deepEqual(tree(), ["Wispa HR Documents - Admin only/Employee Records/Pay/March/Slip.pdf", "Wispa HR Documents - Admin only/Employee Records/Warning.pdf", "Wispa HR Documents/Employee Records/Open.pdf"]);
    const names = [...drive.files.values()].filter((item) => google.path(drive, item).startsWith("Wispa HR Documents/")).map((item) => item.name);
    assert.ok(!names.includes("Pay"), "the folder's name isn't shown either");
  });

  test("a file or folder that becomes admin-only moves out within minutes, and back again", async () => {
    const open = await file("Review.pdf", records);
    await file("Rules.pdf", policies);
    await run();
    await documents.updateDocument(admin, open, details("Review.pdf", "admin_only"));
    await db.query("update hr_document_folders set visibility = 'admin_only' where id = $1", [policies]);
    assert.equal((await soon()).ok, true);
    assert.deepEqual(tree(), ["Wispa HR Documents - Admin only/Company Policies/Rules.pdf", "Wispa HR Documents - Admin only/Employee Records/Review.pdf"]);
    await documents.updateDocument(admin, open, details("Review.pdf"));
    await soon();
    assert.ok(tree().includes("Wispa HR Documents/Employee Records/Review.pdf"));
  });

  test("the copy of a deleted file moves too when its folder becomes admin-only", async () => {
    await documents.deleteDocument(admin, await file("Gone.pdf", records).then(async (made) => (await run(), made)));
    await db.query("update hr_document_folders set visibility = 'admin_only' where id = $1", [records]);
    await soon();
    assert.deepEqual(tree(), ["Wispa HR Documents - Admin only/Employee Records/Gone.pdf"]);
  });

  test("renamed and moved files and folders follow, without a second copy", async () => {
    const one = await file("Draft.pdf", policies);
    await file("Final.pdf", records);
    await run();
    await documents.updateDocument(admin, one, details("Final.pdf"));
    await documents.moveDocument(admin, one, records);
    await db.query("update hr_document_folders set name = 'Staff files', parent_id = $2 where id = $1", [records, policies]);
    await soon();
    assert.deepEqual(tree(), ["Wispa HR Documents/Company Policies/Staff files/Final (2).pdf", "Wispa HR Documents/Company Policies/Staff files/Final.pdf"]);
    assert.equal((await soon()).state, "off");
  });

  test("a new version takes the old one's place and name", async () => {
    const one = await file("Handbook.pdf", policies);
    await run();
    const old = google.file(drive, "Handbook.pdf").id;
    await db.query("update hr_documents set storage_path = $2 where id = $1", [one, put("Handbook two")]);
    const result = await run();
    assert.deepEqual([result.ok, result.copied], [true, 1]);
    assert.deepEqual(tree(), ["Wispa HR Documents/Company Policies/Handbook.pdf"]);
    assert.equal(google.file(drive, "Handbook.pdf").body.toString(), "Handbook two");
    assert.ok(!drive.files.has(old));
  });

  test("a new version that can't be read leaves the old copy alone", async () => {
    const one = await file("Handbook.pdf", policies);
    await run();
    await db.query("update hr_documents set storage_path = 'hr/none/x.pdf' where id = $1", [one]);
    const result = await run();
    assert.match(result.problem!, /^1 HR document couldn’t be opened/);
    assert.equal(google.file(drive, "Handbook.pdf").body.toString(), "Handbook.pdf one");
  });

  test("deleted in the portal: the copy stays, only admins see it, and only an admin removes it", async () => {
    await file("Contract.pdf", records);
    await run();
    await documents.deleteFolder(admin, records);
    await run();
    assert.deepEqual(tree(), ["Wispa HR Documents/Employee Records/Contract.pdf"]);
    assert.deepEqual((await status.getDriveStatus(hr)).ownerless, []);
    const [left] = (await status.getDriveStatus(admin)).ownerless;
    assert.deepEqual([left.kind, left.fileName], ["document", "Contract.pdf"]);
    await assert.rejects(removal.removeOwnerless(hr, left.id), /Only an admin/);
    await removal.removeOwnerless(admin, left.id);
    assert.equal((await backup.removeFromDriveNow(admin.userId)).done, true);
    assert.deepEqual(tree(), []);
  });

  test("a removal Google refuses is listed, and can be ticked off by hand", async () => {
    const one = await file("Contract.pdf", records);
    await run();
    await documents.deleteDocument(admin, one);
    google.onRemove = () => ({ status: 403, reason: "insufficientFilePermissions" });
    await removal.removeOwnerless(admin, (await removal.listOwnerless())[0].id);
    assert.equal((await backup.removeFromDriveNow(admin.userId)).done, false);
    const [left] = await removal.listLeftToRemove();
    assert.ok(left.problem);
    await removal.markRemovedByHand(admin, left.id);
    assert.deepEqual(await removal.listLeftToRemove(), []);
  });

  test("deleted in Drive by hand is copied again", async () => {
    await file("Rules.pdf", policies);
    await run();
    google.folder(drive, "Wispa HR Documents").trashed = true;
    const result = await run();
    assert.equal(result.copied, 1);
    assert.deepEqual(tree(), ["Wispa HR Documents/Company Policies/Rules.pdf"]);
  });

  test("a run that stops halfway is carried on without a second copy", async () => {
    for (let index = 0; index < 18; index += 1) await file(`File ${index}.pdf`, policies);
    let sent = 0;
    google.onUpload = () => {
      sent += 1;
      if (sent === 5) google.down = true;
    };
    assert.equal((await run()).ok, false);
    google.down = false;
    google.onUpload = null;
    assert.deepEqual([(await soon()).waiting, tree().length, new Set(tree()).size], [0, 18, 18]);
  });

  test("before its database update the CV backup works as it did", async () => {
    await file("Rules.pdf", policies);
    const undo = readFileSync("docs/undo-20270109-drive-documents.sql", "utf8");
    const sql = readFileSync(`supabase/migrations/${NAME}`, "utf8");
    await db.getPool().query(undo);
    try {
      const result = await run();
      assert.deepEqual([result.ok, result.copied, result.waiting], [true, 0, 0]);
      assert.equal((await status.getDriveStatus(admin)).documents, null);
      assert.deepEqual(await removal.listLeftToRemove(), []);
      await assert.rejects(removal.removeOwnerless(admin, crypto.randomUUID()));
      assert.equal((await soon()).state, "off");
    } finally {
      await db.getPool().query(sql);
      await db.getPool().query(sql);
      await db.query("insert into schema_migrations (name) values ($1) on conflict do nothing", [NAME]);
    }
    assert.equal((await db.queryOne<{ on: boolean }>("select relrowsecurity as on from pg_class where relname = 'drive_documents'"))!.on, true);
    assert.equal((await run()).copied, 1);
  });
});
