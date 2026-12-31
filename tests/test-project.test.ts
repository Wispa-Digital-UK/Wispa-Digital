import assert from "node:assert/strict";
import { test } from "node:test";
import { checkTestSettings, TEST_PROJECT } from "../scripts/lib/test-project";

const LIVE = "bzcmsetoepgecagqolsj";
const pooler = (ref: string, port = 6543) => `postgresql://postgres.${ref}:made-up-secret@aws-1-ap-south-1.pooler.supabase.com:${port}/postgres`;
const good = {
  DATABASE_URL: pooler(TEST_PROJECT),
  DIRECT_URL: pooler(TEST_PROJECT, 5432),
  SUPABASE_URL: `https://${TEST_PROJECT}.supabase.co`,
  SUPABASE_SERVICE_ROLE_KEY: "made-up-secret",
  BETTER_AUTH_SECRET: "made-up-secret",
};

test("the test project's own addresses are accepted, pooled or direct", () => {
  checkTestSettings(good);
  checkTestSettings({ ...good, DIRECT_URL: `postgresql://postgres:made-up-secret@db.${TEST_PROJECT}.supabase.co:5432/postgres?sslmode=require` });
});

test("one live address among test ones stops everything, and is named", () => {
  for (const [name, value] of Object.entries({ DATABASE_URL: pooler(LIVE), DIRECT_URL: pooler(LIVE, 5432), SUPABASE_URL: `https://${LIVE}.supabase.co` })) {
    assert.throws(() => checkTestSettings({ ...good, [name]: value }), new RegExp(`^Error: ${name} doesn't point at the test project`), name);
  }
});

test("addresses that only look like the test project's are refused", () => {
  const databases = [
    `postgresql://postgres.${LIVE}:${TEST_PROJECT}@aws-1-ap-south-1.pooler.supabase.com:6543/postgres`,
    `postgresql://postgres:x@db.${LIVE}.supabase.co:5432/${TEST_PROJECT}`,
    `${pooler(TEST_PROJECT)}?host=db.${LIVE}.supabase.co`,
    `${pooler(TEST_PROJECT)}?user=postgres.${LIVE}`,
    `postgresql://postgres.${TEST_PROJECT}:x@db.example.invalid:5432/postgres`,
    "postgresql://postgres:postgres@127.0.0.1:5432/postgres",
  ];
  for (const name of ["DATABASE_URL", "DIRECT_URL"]) {
    for (const value of databases) assert.throws(() => checkTestSettings({ ...good, [name]: value }), /doesn't point at the test project/, value);
  }
  for (const value of [`https://${LIVE}.supabase.co/${TEST_PROJECT}`, `https://${TEST_PROJECT}.supabase.co.example.invalid`, `https://${TEST_PROJECT}@${LIVE}.supabase.co`]) {
    assert.throws(() => checkTestSettings({ ...good, SUPABASE_URL: value }), /doesn't point at the test project/, value);
  }
});

test("an empty or unfinished setting is named, and no value is shown", () => {
  assert.throws(() => checkTestSettings({ ...good, DIRECT_URL: "", SUPABASE_SERVICE_ROLE_KEY: " " }), /Fill in DIRECT_URL, SUPABASE_SERVICE_ROLE_KEY/);
  assert.throws(() => checkTestSettings({ ...good, DATABASE_URL: pooler(TEST_PROJECT).replace("made-up-secret", "[YOUR-PASSWORD]") }), /password placeholder/);
  for (const value of [pooler(LIVE), "postgresql://postgres:made-up-secret@bad host/postgres"]) {
    assert.throws(() => checkTestSettings({ ...good, DATABASE_URL: value }), (error: Error) => !error.message.includes("made-up-secret") && error.message.includes("DATABASE_URL"));
  }
});
