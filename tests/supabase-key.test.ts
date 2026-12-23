import assert from "node:assert/strict";
import { test } from "node:test";
import { supabaseKeyKind, supabaseProject } from "@/lib/supabase-key";

/** A made-up legacy key: only its middle part (the claims) is read, so the rest can be anything. */
const legacyKey = (claims: object) => `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.not-a-signature`;

test("names the kind of Supabase key without showing it", () => {
  assert.equal(supabaseKeyKind("sb_secret_QA-TEST-not-a-real-key"), "sb_secret");
  assert.equal(supabaseKeyKind("sb_publishable_QA-TEST-not-a-real-key"), "sb_publishable");
  assert.equal(supabaseKeyKind(legacyKey({ role: "service_role", ref: "qatest" })), "jwt:service_role");
  assert.equal(supabaseKeyKind(legacyKey({ role: "anon" })), "jwt:anon");
  assert.equal(supabaseKeyKind(legacyKey({})), "jwt:no role");
  assert.equal(supabaseKeyKind("eyJhbGciOiJIUzI1NiJ9.%%%.x"), "jwt:unreadable");
  assert.equal(supabaseKeyKind("something-else"), "unknown");
});

test("reads the project ref from a Supabase address", () => {
  assert.equal(supabaseProject("https://qatestref.supabase.co"), "qatestref");
  assert.equal(supabaseProject("https://qatestref.supabase.co/"), "qatestref");
  assert.equal(supabaseProject("not a url"), "unknown");
});
