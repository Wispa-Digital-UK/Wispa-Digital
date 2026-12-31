import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, before, beforeEach, describe, mock, test } from "node:test";
import { strFromU8, unzipSync } from "fflate";
import type { AdminActor } from "@/types/auth";
import type { DrivePlace } from "@/types/drive";
import { FakeGoogle, type FakeAccount } from "./setup/fake-drive";

/*
 * The Google Drive backup from start to finish, on a real database, with stand-ins for Google and for storage. No file or
 * email leaves this machine. Needs a throwaway migrated database in TEST_DATABASE_URL, which this empties of applicants.
 * Any other host is refused: .env.local points at the live site's database.
 */
const url = process.env.TEST_DATABASE_URL ?? "";
const local = Boolean(url) && ["localhost", "127.0.0.1"].includes(new URL(url).hostname);
const A = "backup-a@example.invalid";
const B = "backup-b@example.invalid";
const MINUTE = 60_000;

describe("the Google Drive backup", { skip: !local && "set TEST_DATABASE_URL to a throwaway local database" }, () => {
  let db: typeof import("@/lib/db");
  let backup: typeof import("@/services/drive-backup");
  let connections: typeof import("@/services/drive-connections");
  let status: typeof import("@/services/drive-status");
  let removal: typeof import("@/services/drive-removal");
  let archive: typeof import("@/services/applicant-archive");
  let departments: typeof import("@/services/departments");
  let download: typeof import("@/services/backup-download");
  let sheets: typeof import("@/lib/xlsx-read");
  let google: FakeGoogle;
  let admin: AdminActor;
  let hr: AdminActor;
  let place: DrivePlace | null = "live";
  let key: Buffer | null = randomBytes(32);
  let design = "";
  let developer = "";
  let writer = "";
  const stored = new Map<string, Buffer>();
  const users: string[] = [];

  const one = async <T extends object>(sql: string, params: unknown[] = []) => (await db.queryOne<T & Record<string, unknown>>(sql, params))!;
  const user = async (name: string, role: string, permissions: AdminActor["permissions"]): Promise<AdminActor> => {
    const email = `${name.toLowerCase()}-${crypto.randomUUID()}@example.invalid`;
    const { id } = await one<{ id: string }>("insert into users (name, email) values ($1, $2) returning id", [name, email]);
    users.push(id);
    await db.query("insert into admins (user_id, role, status) values ($1, $2, 'active')", [id, role]);
    return { userId: id, name, email, role: role as AdminActor["role"], permissions };
  };
  const newDepartment = async (name: string) => (await one<{ id: string }>("insert into departments (name, slug) values ($1, 'drive-' || gen_random_uuid()) returning id", [name])).id;
  const newJob = async (title: string, department: string) =>
    (
      await one<{ id: string }>(
        `insert into job_openings (slug, title, department_id, location, employment_type, work_mode, summary, status)
         values ('drive-test-' || gen_random_uuid(), $1, $2, 'London', 'full-time', 'remote', 'x', 'open') returning id`,
        [title, department],
      )
    ).id;
  const apply = async (name: string, job = developer, extra: { on?: string; email?: string; file?: string } = {}) => {
    const id = crypto.randomUUID();
    const path = `cv/${id}/cv.pdf`;
    stored.set(path, Buffer.from(`%PDF-1.4 the CV of ${name} ${id}`));
    await db.query(
      `insert into job_applications (id, job_id, job_title, name, email, phone, status, cv_path, cv_filename, created_at)
       select $1, $2, coalesce((select title from job_openings where id = $2), 'General'), $3, $4, '+44 7700 900123', 'new', $5, $6, $7::timestamptz`,
      [id, job, name, extra.email ?? `${id}@example.invalid`, path, extra.file ?? "cv.pdf", extra.on ?? "2026-03-10T12:00:00Z"],
    );
    return id;
  };
  const connect = async (email: string, expected: string | null = null) => connections.finishConnecting(admin, `code:${email}`, expected);
  const run = (kind: "daily" | "manual" | "more" | "removal" = "daily", budget = 5 * MINUTE) => backup.runDriveBackup(kind, budget);
  const cvs = (account: FakeAccount) => google.tree(account).filter((path) => path.endsWith("CV.pdf") || /CV \(.*\)\.pdf$/.test(path));
  const account = (email: string) => one<{ id: string; status: string; token: string | null; warned: number }>("select * from drive_accounts where email = $1", [email]);
  const notices = async (who = admin) => (await db.query<{ title: string }>("select title from notifications where user_id = $1 order by created_at", [who.userId])).map((row) => row.title);
  const listIn = (where: FakeAccount) => sheets.readFirstSheet(google.file(where, "Hiring Backup/Candidate list.xlsx").body);
  const asked = async (id: string, name: string) => {
    await archive.removeApplicant(admin, id, { reason: "asked", name });
    return backup.removeFromDriveNow(admin.userId);
  };

  before(async () => {
    process.env.DATABASE_URL = url;
    process.env.DIRECT_URL = url;
    process.env.GOOGLE_DRIVE_CLIENT_ID = "test-client";
    process.env.GOOGLE_DRIVE_CLIENT_SECRET = "test-secret";
    process.env.DRIVE_TOKEN_KEY = randomBytes(32).toString("base64");
    const storage = await import("@/lib/storage");
    mock.module("@/lib/storage", {
      namedExports: {
        ...storage,
        downloadObject: async (_bucket: string, path: string) => {
          const file = stored.get(path);
          if (!file) throw new Error("not there");
          return file;
        },
        removeObjects: async (_bucket: string, paths: string[]) => paths.forEach((path) => stored.delete(path)),
      },
    });
    // Trying again after a pause is tested without the pause.
    mock.module("@/lib/wait", { namedExports: { wait: async () => {} } });
    mock.module("@/lib/drive-place", { namedExports: { drivePlace: () => place } });
    const token = await import("@/lib/drive-token");
    mock.module("@/lib/drive-token", { namedExports: { ...token, driveTokenKey: () => key } });
    db = await import("@/lib/db");
    backup = await import("@/services/drive-backup");
    connections = await import("@/services/drive-connections");
    status = await import("@/services/drive-status");
    removal = await import("@/services/drive-removal");
    archive = await import("@/services/applicant-archive");
    departments = await import("@/services/departments");
    download = await import("@/services/backup-download");
    sheets = await import("@/lib/xlsx-read");
    const { allPermissions, defaultGrants } = await import("@/config/permissions");
    admin = await user("Admin", "admin", allPermissions);
    hr = await user("Hina", "hr", defaultGrants.hr);
  });

  const empty = async () => {
    for (const table of ["drive_runs", "drive_files", "drive_copies", "drive_folders", "drive_accounts", "job_applications", "notifications"]) await db.query(`delete from ${table}`);
    await db.query("delete from job_openings where slug like 'drive-test-%'");
    await db.query("delete from departments where slug like 'drive-%'");
  };

  beforeEach(async () => {
    google?.uninstall();
    await empty();
    stored.clear();
    google = new FakeGoogle();
    google.install();
    google.add(A);
    google.add(B);
    place = "live";
    key = randomBytes(32);
    design = await newDepartment("Art team");
    const engineering = await newDepartment("Build team");
    developer = await newJob("Web developer", engineering);
    writer = await newJob("UX writer", design);
  });

  after(async () => {
    google.uninstall();
    await empty();
    await db.query("delete from users where id = any($1::uuid[])", [users]);
    await db.getPool().end();
  });

  test("every CV goes to its folder once, old, closed and archived ones too", async () => {
    const ali = await apply("Ali Khan");
    const old = await apply("Sara Old", writer, { on: "2024-06-01T12:00:00Z" });
    await apply("No Job", null as never);
    await db.query("update job_openings set status = 'closed' where id = $1", [writer]);
    await db.query("update job_applications set archived_at = now() where id = $1", [old]);

    assert.equal(await connect(A), "connected");
    const drive = google.accounts.get(A)!;
    const first = await run();
    assert.deepEqual([first.state, first.ok, first.copied, first.waiting], ["done", true, 3, 0]);
    const wanted = [
      "Wispa Hiring Backup/Art team/UX writer/2024/Sara Old - CV.pdf",
      "Wispa Hiring Backup/Build team/Web developer/2026/Ali Khan - CV.pdf",
      "Wispa Hiring Backup/No department/General applications/2026/No Job - CV.pdf",
    ];
    assert.deepEqual(cvs(drive), wanted);
    assert.deepEqual(google.file(drive, "Ali Khan - CV.pdf").body, stored.get(`cv/${ali}/cv.pdf`));

    const files = drive.files.size;
    const second = await run();
    assert.equal(second.copied, 0);
    assert.deepEqual(cvs(drive), wanted);
    assert.equal(drive.files.size, files, "no second copy, list, export or folder");
    assert.equal((await status.getCopyNote(hr, ali))?.fileName, "Ali Khan - CV.pdf");
  });

  test("the candidate list covers everyone, as text", async () => {
    await apply("=HYPERLINK(1)", developer, { email: "danger@example.invalid" });
    await connect(A);
    await run();
    const [header, row] = listIn(google.accounts.get(A)!);
    assert.deepEqual(header, ["Name", "Email", "Phone", "Department", "Job", "Applied", "Stage", "Score", "CV file", "Folder", "Google account", "Reference"]);
    assert.deepEqual(row.slice(0, 7), ["=HYPERLINK(1)", "danger@example.invalid", "+44 7700 900123", "Build team", "Web developer", "2026-03-10", "New"]);
    assert.deepEqual(row.slice(8, 11), ["=HYPERLINK(1) - CV.pdf", "Build team / Web developer / 2026", A]);
    const raw = strFromU8(unzipSync(google.file(google.accounts.get(A)!, "Candidate list.xlsx").body)["xl/worksheets/sheet1.xml"]);
    assert.ok(!raw.includes("<f>"));
  });

  test("a run that stops halfway is carried on without a second copy", async () => {
    for (let index = 0; index < 20; index += 1) await apply(`Person ${index}`);
    await connect(A);
    const drive = google.accounts.get(A)!;
    let sent = 0;
    // The connection drops after Google has taken the seventh file: we never hear that it arrived.
    google.onUpload = () => {
      sent += 1;
      if (sent === 7) google.down = true;
    };
    const first = await run("daily");
    assert.equal(first.ok, false);
    assert.equal(first.more, true, "it is tried again soon");
    assert.ok(first.copied < 20);

    google.down = false;
    google.onUpload = null;
    const next = await backup.continueDriveBackup(5 * MINUTE);
    assert.equal(next.ok, true);
    assert.equal(next.waiting, 0);
    assert.equal(cvs(drive).length, 20);
    assert.equal(new Set(cvs(drive)).size, 20);
  });

  test("a run out of time says so and the next one goes on", async () => {
    for (let index = 0; index < 4; index += 1) await apply(`Person ${index}`);
    await connect(A);
    const short = await run("daily", 0);
    assert.deepEqual([short.ok, short.more, short.copied, short.waiting], [true, true, 0, 4]);
    const next = await backup.continueDriveBackup(5 * MINUTE);
    assert.deepEqual([next.copied, next.more, next.waiting], [4, false, 0]);
    assert.equal((await backup.continueDriveBackup(5 * MINUTE)).state, "off", "nothing left to do");
  });

  test("two people with one name, and one person with two applications, keep their own files", async () => {
    await apply("Ali Khan");
    await apply("Ali Khan", developer, { on: "2026-04-02T12:00:00Z" });
    await apply("Ali Khan", developer, { on: "2026-04-02T15:00:00Z" });
    await apply("Ali Khan", writer);
    await connect(A);
    await run();
    assert.deepEqual(cvs(google.accounts.get(A)!), [
      "Wispa Hiring Backup/Art team/UX writer/2026/Ali Khan - CV.pdf",
      "Wispa Hiring Backup/Build team/Web developer/2026/Ali Khan - CV (2026-04-02) (2).pdf",
      "Wispa Hiring Backup/Build team/Web developer/2026/Ali Khan - CV (2026-04-02).pdf",
      "Wispa Hiring Backup/Build team/Web developer/2026/Ali Khan - CV.pdf",
    ]);
  });

  test("a new department, HR's own folder name, a renamed job and a moved job", async () => {
    await apply("Ali Khan");
    await connect(A);
    await run();
    const drive = google.accounts.get(A)!;
    const jobFolder = google.folder(drive, "Web developer").id;

    const sales = await newDepartment("Shop team");
    const seller = await newJob("Sales lead", sales);
    await apply("New Seller", seller);
    assert.equal(await status.saveFolderName(hr, "department", sales, "Sales: UK / Ireland"), "Sales UK Ireland");
    await db.query("update job_openings set title = 'Senior web developer' where id = $1", [developer]);
    await run();
    assert.ok(cvs(drive).includes("Wispa Hiring Backup/Sales UK Ireland/Sales lead/2026/New Seller - CV.pdf"));
    assert.equal(google.folder(drive, "Senior web developer").id, jobFolder, "the same folder, renamed");

    await db.query("update job_openings set department_id = $2 where id = $1", [developer, design]);
    // Between the daily runs too, as only a name or place is out of date.
    assert.equal((await backup.continueDriveBackup(5 * MINUTE)).state, "done");
    assert.ok(cvs(drive).includes("Wispa Hiring Backup/Art team/Senior web developer/2026/Ali Khan - CV.pdf"));
    assert.equal(cvs(drive).length, 2);

    await assert.rejects(status.saveFolderName(hr, "department", design, "sales uk ireland"), /has this folder name already/);
    await assert.rejects(status.saveFolderName(hr, "department", design, "Build team"), /has this folder name already/);
    await departments.setDepartmentActive(admin, sales, false);
    await run();
    assert.ok(google.folder(drive, "Sales UK Ireland"), "a department that is switched off keeps its folder");
  });

  test("two jobs with one name get a folder each", async () => {
    const again = await newJob("Web developer", (await one<{ id: string }>("select department_id as id from job_openings where id = $1", [developer])).id);
    await apply("First One");
    await apply("Second One", again);
    await connect(A);
    await run();
    assert.deepEqual(cvs(google.accounts.get(A)!), [
      "Wispa Hiring Backup/Build team/Web developer (2)/2026/Second One - CV.pdf",
      "Wispa Hiring Backup/Build team/Web developer/2026/First One - CV.pdf",
    ]);
  });

  test("a folder someone renamed or moved in Drive stays in use; a deleted one is made again with its CVs", async () => {
    await apply("Ali Khan");
    await connect(A);
    await run();
    const drive = google.accounts.get(A)!;
    const folder = google.folder(drive, "Web developer");
    folder.name = "Developers (Ayesha)";
    folder.parents = [google.folder(drive, "Wispa Hiring Backup").id];
    await apply("Second Person");
    await run();
    assert.ok(cvs(drive).includes("Wispa Hiring Backup/Developers (Ayesha)/2026/Second Person - CV.pdf"));

    folder.trashed = true;
    const again = await run();
    assert.equal(again.copied, 2);
    assert.deepEqual(cvs(drive), ["Wispa Hiring Backup/Build team/Web developer/2026/Ali Khan - CV.pdf", "Wispa Hiring Backup/Build team/Web developer/2026/Second Person - CV.pdf"]);
    assert.ok((await notices()).includes("Backup files were deleted in Google Drive"));
    assert.deepEqual(await notices(hr), [], "HR isn't told about it");
  });

  test("the main folder deleted for good is made again with everything in it", async () => {
    await apply("Ali Khan");
    await connect(A);
    await run();
    const drive = google.accounts.get(A)!;
    drive.files.clear();
    const again = await run();
    assert.equal(again.ok, true);
    assert.deepEqual(cvs(drive), ["Wispa Hiring Backup/Build team/Web developer/2026/Ali Khan - CV.pdf"]);
    assert.equal(listIn(drive).length, 2);
  });

  test("a warning at 80 percent, once", async () => {
    await connect(A);
    const drive = google.accounts.get(A)!;
    drive.other = drive.limit! * 0.81;
    await run();
    await run();
    assert.deepEqual((await notices()).filter((title) => /filling up/.test(title)), ["A Google Drive account is filling up"]);
    drive.other = 0;
    await run();
    assert.equal((await account(A)).warned, 0);
  });

  test("a full account hands over to the next, and its old CVs stay as they were", async () => {
    const first = await apply("First Person");
    await connect(A);
    await run();
    const [a, b] = [google.accounts.get(A)!, google.accounts.get(B)!];
    assert.equal(await connect(B), "added");
    assert.equal((await account(B)).status, "old", "a second account waits its turn");
    a.other = a.limit! * 0.96;
    await apply("Second Person");
    const next = await run();
    assert.deepEqual([next.ok, next.copied, next.waiting], [true, 1, 0]);
    assert.deepEqual(cvs(a), ["Wispa Hiring Backup/Build team/Web developer/2026/First Person - CV.pdf"]);
    assert.deepEqual(cvs(b), ["Wispa Hiring Backup/Build team/Web developer/2026/Second Person - CV.pdf"]);
    assert.deepEqual([(await account(A)).status, (await account(B)).status], ["full", "active"]);
    const seen = (await status.getDriveStatus(hr)).accounts;
    for (const [email, drive] of [[A, a], [B, b]] as const) {
      const root = google.folder(drive, "Wispa Hiring Backup").id;
      assert.equal(seen.find((row) => row.email === email)?.folderUrl, `https://drive.google.com/drive/folders/${root}`, "each account opens its own folder");
    }
    assert.match((await status.getCopyNote(hr, first))!.url!, /^https:\/\/drive\.google\.com\/file\/d\//);

    const people = listIn(b).slice(1);
    assert.deepEqual(people.map((row) => [row[0], row[10]]).sort(), [["First Person", A], ["Second Person", B]], "one list for everyone");
    assert.ok(!google.tree(a).some((path) => path.endsWith("Candidate list.xlsx")));
    assert.match(sheets.readFirstSheet(google.file(a, "Candidate list has moved.xlsx").body)[1][0], new RegExp(B));
    assert.ok((await notices()).includes("The hiring backup moved to another account"));
  });

  test("Google says full in the middle of a run: the same run goes on in the next account", async () => {
    await connect(A);
    await connect(B);
    const a = google.accounts.get(A)!;
    for (let index = 0; index < 8; index += 1) await apply(`Person ${index}`);
    let sent = 0;
    google.onUpload = (name, where) => (where === a && name.endsWith(".pdf") && (sent += 1) > 3 ? { status: 403, reason: "storageQuotaExceeded" } : null);
    const result = await run();
    assert.equal(result.waiting, 0);
    assert.equal(cvs(a).length + cvs(google.accounts.get(B)!).length, 8);
    assert.equal(cvs(a).length, 3);
  });

  test("full with no other account: new CVs wait, with a clear warning, and none is lost", async () => {
    await connect(A);
    google.accounts.get(A)!.other = google.accounts.get(A)!.limit! * 0.97;
    const id = await apply("Waiting Person");
    const result = await run();
    assert.deepEqual([result.ok, result.copied, result.waiting], [false, 0, 1]);
    assert.match(result.problem!, /Add another account/);
    assert.deepEqual(await status.getCopyNote(hr, id), { savedAt: null, url: null, fileName: null });
    assert.ok((await notices()).includes("The hiring backup is waiting"));
    assert.ok(stored.has(`cv/${id}/cv.pdf`));

    await connect(B);
    assert.deepEqual([(await run()).copied, (await account(B)).status], [1, "active"]);
  });

  test("an account Google cut off is marked, told once a day, and works again after reconnecting", async () => {
    await apply("Ali Khan");
    await connect(A);
    await run();
    const drive = google.accounts.get(A)!;
    drive.cutOff = true;
    // Applying never talks to Google, so it can't notice.
    google.calls = [];
    await apply("Applied Meanwhile");
    assert.equal(google.calls.length, 0);
    const result = await run();
    assert.equal(result.ok, false);
    assert.equal((await account(A)).token, null);
    assert.match(result.problem!, /no longer connected/);
    assert.ok((await notices()).includes("A Google Drive account was disconnected"));
    await run();
    assert.equal((await notices()).filter((title) => title === "The hiring backup didn’t work").length, 1);

    const { id } = await account(A);
    assert.equal(await connections.finishConnecting(admin, `code:${B}`, id), "other_account");
    assert.equal(await connect(A, id), "reconnected");
    const again = await run();
    assert.deepEqual([again.ok, again.copied], [true, 1]);
    assert.equal(cvs(drive).length, 2, "the earlier copy wasn't made twice");
  });

  test("Google not answering: the run fails kindly and the portal's numbers stay", async () => {
    await apply("Ali Khan");
    await connect(A);
    google.down = true;
    const result = await run();
    assert.deepEqual([result.ok, result.waiting], [false, 1]);
    assert.equal((await account(A)).status, "active", "it isn't marked as disconnected");
    assert.match(result.problem!, /isn’t answering|could be opened/);
  });

  test("no backup for two days is told, once", async () => {
    await connect(A);
    await db.query("update drive_accounts set connected_at = now() - interval '3 days'");
    await backup.continueDriveBackup(MINUTE);
    await backup.continueDriveBackup(MINUTE);
    assert.deepEqual((await notices()).filter((title) => /2 days/.test(title)), ["No hiring backup has worked for 2 days"]);
  });

  test("only an admin can connect, disconnect, download or remove", async () => {
    await connect(A);
    const { id } = await account(A);
    await assert.rejects(connections.startConnecting(hr, "state", null), /Only an admin/);
    await assert.rejects(connections.finishConnecting(hr, `code:${B}`, null), /Only an admin/);
    await assert.rejects(connections.disconnectAccount(hr, id), /Only an admin/);
    await assert.rejects(connections.makeActive(hr, id), /Only an admin/);
    await assert.rejects(download.streamBackup(hr, {}), /Only an admin/);
    await assert.rejects(download.listBackupParts(hr), /Only an admin/);
    await assert.rejects(removal.listCopiesOf(hr, []), /Only an admin/);
    await assert.rejects(removal.markRemovedByHand(hr, id), /Only an admin/);
    await assert.rejects(removal.removeOwnerless(hr, id), /Only an admin/);
    assert.deepEqual((await status.getDriveStatus(hr)).leftToRemove, []);
    await assert.rejects(status.getDriveStatus({ ...hr, permissions: [] }));
    await assert.rejects(status.saveFolderName({ ...hr, permissions: ["jobs:view"] }, "department", design, "X"));
  });

  test("connecting is refused in plain words when it can't work", async () => {
    google.accounts.get(A)!.noDrive = true;
    assert.equal(await connect(A), "blocked");
    google.accounts.get(B)!.scope = "openid";
    assert.equal(await connect(B), "not_allowed");
    assert.equal(await connect("nobody@example.invalid"), "expired");
    google.badKeys = true;
    assert.equal(await connect(A), "setup");
    assert.equal((await one<{ n: number }>("select count(*)::int as n from drive_accounts")).n, 0);
    assert.match(await (async () => { google.badKeys = false; return connections.startConnecting(admin, "word", null); })(), /scope=https%3A%2F%2Fwww\.googleapis\.com%2Fauth%2Fdrive\.file&access_type=offline&prompt=consent/);
  });

  test("the token is stored encrypted, and a missing or changed key stops only the backup", async () => {
    await apply("Ali Khan");
    await connect(A);
    const { token } = await account(A);
    assert.ok(token?.startsWith("v1.") && !token.includes("refresh"));
    const right = key;
    key = null;
    const missing = await run();
    assert.match(missing.problem!, /DRIVE_TOKEN_KEY/);
    key = randomBytes(32);
    const wrong = await run();
    assert.match(wrong.problem!, /isn’t the one the accounts were connected with/);
    assert.ok((await account(A)).token, "the connection is kept for when the key is back");
    assert.equal(google.tree(google.accounts.get(A)!).length, 0);
    assert.ok((await notices()).includes("The hiring backup didn’t work"));
    key = right;
    assert.equal((await run()).copied, 1);
  });

  test("it refuses to run anywhere but the live site or the test project", async () => {
    await apply("Ali Khan");
    await connect(A);
    google.calls = [];
    place = null;
    assert.equal((await run()).state, "off");
    assert.equal((await backup.continueDriveBackup(MINUTE)).state, "off");
    await assert.rejects(connections.startConnecting(admin, "word", null), /only on the live site/);
    assert.equal(google.calls.length, 0);
    place = "test";
    await run();
    assert.ok(google.tree(google.accounts.get(A)!).every((path) => path.startsWith("Wispa Hiring") || path.startsWith("TEST ")));
  });

  test("backups from the test project go to folders of their own", async () => {
    place = "test";
    await apply("Ali Khan");
    await connect(A);
    await run();
    assert.ok(google.tree(google.accounts.get(A)!).every((path) => path.startsWith("TEST Wispa Hiring ")));
  });

  test("two runs never go at the same time, and one that crashed doesn't block for long", async () => {
    await apply("Ali Khan");
    await connect(A);
    const both = await Promise.all([run(), run("manual")]);
    assert.deepEqual(both.map((item) => item.state).sort(), ["busy", "done"]);
    await db.query("insert into drive_runs (kind, started_at) values ('daily', now() - interval '2 minutes')");
    assert.equal((await run()).state, "busy");
    await db.query("update drive_runs set started_at = now() - interval '10 minutes' where status = 'running'");
    assert.equal((await run()).state, "done");
  });

  test("a CV that can't be read is counted, not named, and the others go on", async () => {
    const lost = await apply("Lost File");
    await apply("Fine File");
    stored.delete(`cv/${lost}/cv.pdf`);
    await connect(A);
    const result = await run();
    assert.deepEqual([result.ok, result.copied, result.waiting], [true, 1, 1]);
    assert.match(result.problem!, /^1 CV file couldn’t be opened/);
    assert.ok(!result.problem!.includes("Lost"));
  });

  test("a weekly export is kept apart, and only the last eight stay", async () => {
    const id = await apply("Ali Khan");
    await db.query("insert into application_notes (application_id, author_id, body) values ($1, $2, 'Strong on React')", [id, admin.userId]);
    await db.query("insert into offers (application_id, status, salary, currency, period, expires_on) values ($1, 'draft', 98765, 'GBP', 'year', current_date + 7)", [id]);
    await connect(A);
    const drive = google.accounts.get(A)!;
    await run();
    const exports = () => google.tree(drive).filter((path) => path.startsWith("Wispa Hiring Exports - Admin only/"));
    assert.equal(exports().length, 1);
    const all = Object.values(unzipSync(google.file(drive, exports()[0]).body)).map((part) => strFromU8(part)).join();
    assert.ok(all.includes("Strong on React"));
    assert.ok(!all.includes("98765"), "no pay in the export");
    await run();
    assert.equal(exports().length, 1, "not every day");
    for (let week = 0; week < 9; week += 1) {
      await db.query("update drive_files set saved_at = saved_at - interval '7 days' where kind = 'export'");
      await run();
    }
    assert.equal(exports().length, 8);
  });

  test("removing someone takes them out of every account, list and export", async () => {
    const email = "gone@example.invalid";
    const id = await apply("Gone Person", developer, { email });
    await connect(A);
    await run();
    const [a, b] = [google.accounts.get(A)!, google.accounts.get(B)!];
    await connect(B);
    await connections.makeActive(admin, (await account(B)).id);
    const other = await apply("Gone Person", writer, { email });
    await apply("Staying Person");
    await run();
    assert.equal((await removal.listCopiesOf(admin, [id, other])).length, 2);

    assert.deepEqual(await asked(id, "Gone Person"), { done: true });
    for (const drive of [a, b]) {
      assert.ok(![...drive.files.values()].some((file) => file.name.includes("Gone")), "not even in the bin");
      for (const file of [...drive.files.values()].filter((item) => item.name.endsWith(".xlsx"))) {
        for (const body of [file.body, ...file.earlier]) {
          const words = Object.values(unzipSync(body)).map((part) => strFromU8(part)).join();
          assert.ok(!words.includes("Gone Person") && !words.includes(email), `${file.name} still names them`);
        }
      }
    }
    assert.deepEqual(listIn(b).slice(1).map((row) => row[0]), ["Staying Person"]);
    assert.equal(google.tree(b).filter((path) => path.includes("Hiring export")).length, 1);
    assert.deepEqual(await removal.listLeftToRemove(), []);
    assert.equal((await one<{ n: number }>("select count(*)::int as n from drive_copies")).n, 1);
  });

  test("what can't be removed is listed with why and a link, and older exports stay until there is a new one", async () => {
    const id = await apply("Gone Person");
    await apply("Staying Person");
    await connect(A);
    await run();
    const drive = google.accounts.get(A)!;
    google.onRemove = (file) => (file.name.startsWith("Gone") ? { status: 403, reason: "insufficientFilePermissions" } : null);
    google.onUpload = (name) => (name.startsWith("Hiring export") ? { status: 403, reason: "insufficientFilePermissions" } : null);
    assert.deepEqual(await asked(id, "Gone Person"), { done: false });
    const left = await removal.listLeftToRemove();
    assert.deepEqual(left.map((item) => item.kind), ["copy", "file"]);
    assert.ok(left.every((item) => item.problem && item.url.startsWith("https://drive.google.com/") && item.email === A));
    assert.equal(google.tree(drive).filter((path) => path.includes("Hiring export")).length, 1);
    assert.ok((await notices()).includes("Some files are still in Google Drive"));

    google.onRemove = null;
    google.onUpload = null;
    assert.deepEqual(await backup.removeFromDriveNow(admin.userId), { done: true });
    assert.ok(!google.tree(drive).some((path) => path.includes("Gone")));
  });

  test("a copy in a disconnected account waits on the list until it is reconnected or removed by hand", async () => {
    const id = await apply("Gone Person");
    await connect(A);
    await run();
    await connect(B);
    await connections.disconnectAccount(admin, (await account(A)).id);
    await run();
    assert.deepEqual(await asked(id, "Gone Person"), { done: false });
    const left = await removal.listLeftToRemove();
    assert.ok(left.length >= 1 && left.every((item) => item.email === A && !item.connected && /isn’t connected/.test(item.problem!)));
    assert.equal(cvs(google.accounts.get(A)!).length, 1);
    for (const item of left.filter((trace) => trace.kind === "file")) await removal.markRemovedByHand(admin, item.id);
    assert.equal(await connect(A, (await account(A)).id), "reconnected");
    assert.deepEqual(await backup.removeFromDriveNow(admin.userId), { done: true });
    assert.equal(cvs(google.accounts.get(A)!).length, 0);
  });

  test("someone removed before the first backup never gets to Drive", async () => {
    const id = await apply("Gone Person");
    await archive.removeApplicant(admin, id, { reason: "mistake", name: "Gone Person" });
    await connect(A);
    assert.equal((await run()).copied, 0);
  });

  test("a copy without an owner is shown to admins and can be removed", async () => {
    const id = await apply("Left Behind");
    await connect(A);
    await run();
    await db.query("delete from job_applications where id = $1", [id]);
    const [copy] = (await status.getDriveStatus(admin)).ownerless;
    assert.equal(copy.fileName, "Left Behind - CV.pdf");
    await run();
    assert.equal(cvs(google.accounts.get(A)!).length, 1, "nothing is deleted without being asked");
    await removal.removeOwnerless(admin, copy.id);
    assert.deepEqual(await backup.removeFromDriveNow(admin.userId), { done: true });
    assert.equal(cvs(google.accounts.get(A)!).length, 0);
  });

  test("the ZIP has the same folders and names, the list, and what is missing", async () => {
    await apply("Ali Khan");
    await connect(A);
    await run();
    await apply("Ali Khan", developer, { on: "2026-05-05T12:00:00Z" });
    const lost = await apply("Lost File", writer);
    stored.delete(`cv/${lost}/cv.pdf`);
    const parts = await download.listBackupParts(admin);
    assert.deepEqual(parts.map((part) => [part.label, part.files]), [["Everything", 3]]);
    const zip = unzipSync(new Uint8Array(await new Response(await download.streamBackup(admin, {})).arrayBuffer()));
    assert.deepEqual(Object.keys(zip).sort(), [
      "Build team/Web developer/2026/Ali Khan - CV (2026-05-05).pdf",
      "Build team/Web developer/2026/Ali Khan - CV.pdf",
      "Candidate list.xlsx",
      "Not included.txt",
    ]);
    assert.match(strFromU8(zip["Not included.txt"]), /UX writer\/2026\/Lost File - CV\.pdf/);
    const logged = await one<{ actor_email: string; summary: string }>("select actor_email, summary from activity_log where entity_type = 'drive_backup' and action = 'download' order by id desc limit 1");
    assert.deepEqual([logged.actor_email, logged.summary], [admin.email, "Downloaded the hiring backup (3 CVs)"]);
    const some = unzipSync(new Uint8Array(await new Response(await download.streamBackup(admin, { department: design })).arrayBuffer()));
    assert.ok(!Object.keys(some).some((name) => name.startsWith("Build team")));
  });

  test("the candidates and their CVs come back from the downloaded folders alone", async () => {
    const ali = await apply("Ali Khan");
    const sara = await apply("Sara Old", writer, { on: "2024-06-01T12:00:00Z" });
    await apply("No Job", null as never);
    await db.query("update job_applications set status = 'talent_pool', archived_at = now() where id = $1", [sara]);
    await connect(A);
    await run();
    const [a, b] = [google.accounts.get(A)!, google.accounts.get(B)!];
    await connect(B);
    await connections.makeActive(admin, (await account(B)).id);
    await apply("In The Second");
    await run();
    const before = await db.query("select id, name, email, phone, job_title, status, archived_at is not null as archived, created_at::date::text as day from job_applications order by id");
    const cv = stored.get(`cv/${ali}/cv.pdf`)!;

    // What someone has after downloading both accounts' folders and unpacking them next to each other.
    const folder = mkdtempSync(join(tmpdir(), "wispa-restore-"));
    try {
      for (const [name, drive] of [["one", a], ["two", b]] as const) {
        for (const file of [...drive.files.values()].filter((item) => !item.mimeType.endsWith("folder"))) {
          const target = join(folder, name, google.path(drive, file));
          mkdirSync(dirname(target), { recursive: true });
          writeFileSync(target, file.body);
        }
      }
      await db.query("delete from job_applications");
      await db.query("delete from job_openings where slug like 'drive-test-%'");
      await db.query("delete from departments where slug like 'drive-%'");
      const { restoreBackup } = await import("../scripts/lib/restore-drive");
      const uploaded = new Map<string, Buffer>();
      const upload = async (path: string, body: Buffer) => void uploaded.set(path, body);
      const result = await restoreBackup(folder, db.getPool() as never, upload);
      assert.deepEqual(result, { people: 4, cvs: 4, already: 0, missing: [] });
      const back = await db.query("select id, name, email, phone, job_title, status, archived_at is not null as archived, created_at::date::text as day from job_applications order by id");
      assert.deepEqual(back, before);
      const row = await one<{ cv_path: string; department: string }>("select a.cv_path, d.name as department from job_applications a join job_openings j on j.id = a.job_id join departments d on d.id = j.department_id where a.id = $1", [ali]);
      assert.deepEqual([uploaded.get(row.cv_path), row.department], [cv, "Build team"]);
      assert.equal((await restoreBackup(folder, db.getPool() as never, upload)).already, 4, "running it twice adds nobody twice");
    } finally {
      rmSync(folder, { recursive: true, force: true });
      await db.query("delete from job_applications");
      await db.query("delete from job_openings where slug like 'restored-%'");
      await db.query("delete from departments where name in ('Build team', 'Art team')");
    }
  });

  test("nothing in a log line has a name, an email or a token", async () => {
    const lines: string[] = [];
    const spy = mock.method(console, "error", (...parts: unknown[]) => lines.push(JSON.stringify(parts)));
    const lost = await apply("Secret Name", developer, { email: "secret@example.invalid" });
    stored.delete(`cv/${lost}/cv.pdf`);
    await connect(A);
    await run();
    google.accounts.get(A)!.cutOff = true;
    await run();
    google.badKeys = true;
    await connect(A);
    spy.mock.restore();
    assert.ok(lines.length >= 3);
    assert.ok(!/Secret|secret@|refresh:|access:|backup-a@/.test(lines.join("\n")), lines.join("\n"));
  });
});
