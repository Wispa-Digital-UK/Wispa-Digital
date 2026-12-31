import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, describe, mock, test } from "node:test";
import type { AdminActor } from "@/types/auth";

/*
 * The new code on a database that hasn't had the Drive update yet, which is how it can go live. Takes the update back with
 * its undo file and then puts it on again, so both files are tried out too. Needs a throwaway database.
 */
const url = process.env.TEST_DATABASE_URL ?? "";
const local = Boolean(url) && ["localhost", "127.0.0.1"].includes(new URL(url).hostname);
const NAME = "20270108000000_drive_backup.sql";
/** Came later and needs the first one. */
const DOCUMENTS = "20270109000000_drive_documents.sql";

describe("the portal before the Drive update", { skip: !local && "set TEST_DATABASE_URL to a throwaway local database" }, () => {
  let db: typeof import("@/lib/db");
  let admin: AdminActor;
  let id = "";

  before(async () => {
    process.env.DATABASE_URL = url;
    process.env.DIRECT_URL = url;
    const storage = await import("@/lib/storage");
    mock.module("@/lib/storage", { namedExports: { ...storage, removeObjects: async () => {} } });
    db = await import("@/lib/db");
    await db.getPool().query(readFileSync("docs/undo-20270109-drive-documents.sql", "utf8"));
    await db.getPool().query(readFileSync(`docs/undo-${NAME.replace(/^(\d{8})\d+_drive_backup/, "$1-drive-backup")}`, "utf8"));
    const { allPermissions } = await import("@/config/permissions");
    const row = await db.queryOne<{ id: string }>("insert into users (name, email) values ('Admin', $1) returning id", [`${crypto.randomUUID()}@example.invalid`]);
    admin = { userId: row!.id, name: "Admin", email: "admin@example.invalid", role: "admin", permissions: allPermissions };
    id = crypto.randomUUID();
    await db.query("insert into job_applications (id, job_title, name, email, status, cv_path) values ($1, 'General', 'Early Bird', 'early@example.invalid', 'new', 'cv/early.pdf')", [id]);
  });

  after(async () => {
    const sql = readFileSync(`supabase/migrations/${NAME}`, "utf8");
    await db.getPool().query(sql);
    await db.getPool().query(sql);
    await db.getPool().query(readFileSync(`supabase/migrations/${DOCUMENTS}`, "utf8"));
    await db.query("insert into schema_migrations (name) values ($1), ($2) on conflict do nothing", [NAME, DOCUMENTS]);
    assert.equal((await db.queryOne<{ n: number }>("select count(*)::int as n from information_schema.tables where table_name like 'drive\\_%'"))!.n, 6);
    assert.equal((await db.queryOne<{ n: number }>("select count(*)::int as n from pg_class where relname like 'drive\\_%' and relkind = 'r' and relrowsecurity"))!.n, 6);
    await db.query("delete from users where id = $1", [admin.userId]);
    await db.getPool().end();
  });

  test("settings, profiles, folder names and the ZIP work, and the backup says what it is waiting for", async () => {
    const status = await import("@/services/drive-status");
    const { listCopiesOf } = await import("@/services/drive-removal");
    const { runDriveBackup, continueDriveBackup } = await import("@/services/drive-backup");
    const { listBackupParts } = await import("@/services/backup-download");
    const seen = await status.getDriveStatus(admin);
    assert.deepEqual([seen.readiness.ok, seen.accounts.length], [false, 0]);
    assert.match(seen.readiness.ok ? "" : seen.readiness.message, /database update/);
    assert.equal(await status.getCopyNote(admin, id), null);
    assert.deepEqual(await listCopiesOf(admin, [id]), []);
    const [department] = await status.listFolderNames(admin);
    assert.equal(department.folder, null);
    await assert.rejects(status.saveFolderName(admin, "department", department.id, "New name"), /database update/);
    assert.equal((await runDriveBackup("daily", 60_000)).state, "off");
    assert.equal((await continueDriveBackup(60_000)).state, "off");
    assert.ok((await listBackupParts(admin))[0].files >= 1);
  });

  test("someone can still be removed for good", async () => {
    const { removeApplicant } = await import("@/services/applicant-archive");
    assert.deepEqual(await removeApplicant(admin, id, { reason: "mistake", name: "Early Bird" }), { inDrive: false });
    assert.equal(await db.queryOne("select 1 from job_applications where id = $1", [id]), null);
  });
});
