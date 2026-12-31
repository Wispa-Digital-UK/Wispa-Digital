import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { beforeEach, describe, mock, test } from "node:test";
import { TEST_PROJECT } from "@/config/drive";
import { driveFault } from "@/lib/drive-error";
import { documentFileName, documentPlace, cleanName, cvFileName, departmentKey, driveLayout, jobKey, yearKey } from "@/lib/drive-names";
import { workbook } from "@/lib/xlsx";
import { readFirstSheet } from "@/lib/xlsx-read";

const LIVE = "abcdefghijklmnopqrst";
const settings: Record<string, string | undefined> = {};
mock.module("@/lib/env", { namedExports: { env: () => settings } });
const { drivePlace } = await import("@/lib/drive-place");
const { driveTokenKey, openToken, sealToken } = await import("@/lib/drive-token");
const { readDriveState, newDriveState } = await import("@/lib/drive-state");

describe("where the backup may run", () => {
  const pooler = (project: string) => `postgresql://postgres.${project}:secret@aws-1-eu-west-1.pooler.supabase.com:5432/postgres`;
  const at = (database: string, api: string, vercel?: string) => {
    Object.assign(settings, { DATABASE_URL: database, SUPABASE_URL: api });
    if (vercel) process.env.VERCEL_ENV = vercel;
    else delete process.env.VERCEL_ENV;
    return drivePlace();
  };
  beforeEach(() => delete process.env.VERCEL_ENV);

  test("only the live site, or the test project", () => {
    const [live, testing] = [`https://${LIVE}.supabase.co`, `https://${TEST_PROJECT}.supabase.co`];
    assert.equal(at(pooler(LIVE), live, "production"), "live");
    assert.equal(at(pooler(LIVE), live), null, "a developer's computer on the live database");
    assert.equal(at(pooler(LIVE), live, "preview"), null, "a preview");
    assert.equal(at(pooler(LIVE), live, "development"), null);
    assert.equal(at(pooler(TEST_PROJECT), testing), "test");
    assert.equal(at(pooler(TEST_PROJECT), testing, "production"), null, "the live site on the test project by mistake");
    assert.equal(at(pooler(TEST_PROJECT), live), null);
    assert.equal(at(pooler(LIVE), testing), null);
    assert.equal(at(pooler(LIVE), testing, "production"), null, "one address of each");
    assert.equal(at("postgres://postgres@127.0.0.1:5432/postgres", "http://localhost:54321", "production"), null);
  });
});

describe("the stored connection", () => {
  test("opens only with its own key and account", () => {
    const key = randomBytes(32);
    const sealed = sealToken(key, "account-1", "1//refresh");
    assert.ok(!sealed.includes("refresh"));
    assert.equal(openToken(key, "account-1", sealed), "1//refresh");
    assert.equal(openToken(key, "account-2", sealed), null);
    assert.equal(openToken(randomBytes(32), "account-1", sealed), null);
    assert.equal(openToken(key, "account-1", `${sealed.slice(0, -2)}AA`), null);
    assert.equal(openToken(key, "account-1", "nonsense"), null);
    assert.notEqual(sealToken(key, "account-1", "1//refresh"), sealed);
  });

  test("takes a key of 32 bytes as base64 or hex, and nothing weaker", () => {
    const key = randomBytes(32);
    const read = (text?: string) => {
      settings.DRIVE_TOKEN_KEY = text;
      return driveTokenKey();
    };
    assert.deepEqual(read(key.toString("base64")), key);
    assert.deepEqual(read(` ${key.toString("hex")} `), key);
    for (const bad of [undefined, "", "password", randomBytes(16).toString("base64"), `${key.toString("base64")}extra`]) {
      assert.equal(read(bad), null, String(bad));
    }
  });
});

test("the way back from Google belongs to the browser that left", () => {
  const { state, cookie } = newDriveState(null);
  assert.equal(readDriveState(state, cookie), null);
  const id = crypto.randomUUID();
  const other = newDriveState(id);
  assert.equal(readDriveState(other.state, other.cookie), id);
  for (const [a, b] of [[state, other.cookie], [state, undefined], [null, cookie], ["", "."], ["short", cookie]] as const) assert.equal(readDriveState(a, b), false);
});

describe("folder and file names", () => {
  test("are safe everywhere", () => {
    assert.equal(cleanName(' R&D / "AI": <Team>? '), "R&D AI Team");
    assert.equal(cleanName("..\\..\\etc"), "etc");
    assert.equal(cleanName("Ayesha\u202Efdp.exe\u0000"), "Ayesha fdp.exe");
    assert.equal(cleanName("CON"), "CON_");
    assert.equal(cleanName("   ", "No name"), "No name");
    assert.equal(cleanName("محمد علی"), "محمد علی");
    assert.equal(cleanName("Jose\u0301"), "José");
    assert.equal(Array.from(cleanName("😀".repeat(300))).length, 100);
    assert.ok(!cleanName(`${"a".repeat(99)}. b`).endsWith("."));
  });

  test("a CV's name gets the day, then a number, when it is taken", () => {
    const taken = new Set<string>();
    const cv = { name: "Ali Khan", cv_filename: "My CV.PDF", cv_path: "cv/x/y.pdf", applied_on: "2026-03-10" };
    assert.deepEqual([1, 2, 3].map(() => cvFileName(cv, taken)), ["Ali Khan - CV.pdf", "Ali Khan - CV (2026-03-10).pdf", "Ali Khan - CV (2026-03-10) (2).pdf"]);
    assert.equal(cvFileName({ ...cv, name: "ALI KHAN" }, taken), "ALI KHAN - CV (2026-03-10) (3).pdf");
    assert.equal(cvFileName({ ...cv, name: "Bo", cv_filename: null, cv_path: "cv/x/y.docx" }, taken), "Bo - CV.docx");
  });

  test("every folder has one place", () => {
    const layout = driveLayout(
      [
        { id: "d1", name: "Design", folder: null },
        { id: "d2", name: "Sales", folder: "Commercial" },
        { id: "d3", name: "Commercial", folder: null },
      ],
      [
        { id: "j1", name: "Writer", folder: null, departmentId: "d1" },
        { id: "j2", name: "writer", folder: null, departmentId: "d1" },
        { id: "j3", name: "Writer", folder: null, departmentId: "d2" },
      ],
      "live",
    );
    assert.deepEqual(layout.pathOf(yearKey("j2", "2026")), ["Wispa Hiring Backup", "Design", "writer (2)", "2026"]);
    assert.deepEqual(layout.pathOf(jobKey("j3")), ["Wispa Hiring Backup", "Commercial", "Writer"]);
    assert.equal(layout.nameOf(departmentKey("d3")), "Commercial (2)");
    assert.deepEqual(layout.pathOf(yearKey(null, "2025")), ["Wispa Hiring Backup", "No department", "General applications", "2025"]);
    assert.equal(layout.has(yearKey("gone", "2025")), false);
    assert.deepEqual(layout.pathOf("exports"), ["Wispa Hiring Exports - Admin only"]);
  });
});

test("what Google says is told apart", () => {
  const of = (status: number, reason: string) => driveFault(status, { error: { errors: [{ reason }] } }).fault;
  assert.equal(of(403, "storageQuotaExceeded"), "full");
  assert.equal(of(403, "userRateLimitExceeded"), "busy");
  assert.equal(of(403, "dailyLimitExceeded"), "busy");
  assert.equal(of(429, "rateLimitExceeded"), "busy");
  assert.equal(of(503, "backendError"), "busy");
  assert.equal(of(404, "notFound"), "gone");
  assert.equal(of(409, "fileIdInUse"), "exists");
  assert.equal(of(401, "authError"), "signed_out");
  assert.equal(of(403, "domainPolicy"), "blocked");
  assert.equal(of(403, "accessNotConfigured"), "setup");
  assert.equal(of(403, "insufficientFilePermissions"), "other");
  assert.equal(driveFault(400, { error: "invalid_grant" }).fault, "signed_out");
  assert.equal(driveFault(401, { error: "invalid_client" }).fault, "setup");
  assert.equal(driveFault(502, null).fault, "busy");
});

test("an Excel file reads back as it was written", () => {
  const rows = [["Name", "Score"], ['A & <b> "q"', "=1+1"], ["", "محمد"]];
  const file = workbook([{ name: "One", widths: [10, 10], rows: rows.map((row) => row.map((value) => ({ value, style: "text" as const }))) }]);
  assert.deepEqual(readFirstSheet(file), rows);
});

test("HR documents have folders apart from the CVs, and the admin-only ones apart from the rest", () => {
  const layout = driveLayout([], [], "test", [
    { id: "a", name: "Records", parentId: null, adminOnly: false },
    { id: "b", name: "Pay", parentId: "a", adminOnly: true },
    { id: "c", name: "March", parentId: "b", adminOnly: false },
  ]);
  assert.deepEqual(layout.pathOf(documentPlace(layout, "a", false)), ["TEST Wispa HR Documents", "Records"]);
  assert.deepEqual(layout.pathOf(documentPlace(layout, "a", true)), ["TEST Wispa HR Documents - Admin only", "Records"]);
  assert.deepEqual(layout.pathOf(documentPlace(layout, "c", false)), ["TEST Wispa HR Documents - Admin only", "Records", "Pay", "March"]);
  assert.equal(documentFileName("Plan.v2.pdf", new Set(["plan.v2.pdf"])), "Plan.v2 (2).pdf");
  assert.equal(documentFileName("???.pdf", new Set()), "Document.pdf");
});
