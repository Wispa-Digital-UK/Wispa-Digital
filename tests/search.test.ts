import assert from "node:assert/strict";
import { test } from "node:test";
import { searchPatterns } from "@/services/search";

test("every word of the term becomes its own pattern, so words match in any order", () => {
  assert.deepEqual(searchPatterns("wispa digital project"), ["%wispa%", "%digital%", "%project%"]);
  assert.deepEqual(searchPatterns("  Website   redesign "), ["%Website%", "%redesign%"]);
  assert.deepEqual(searchPatterns("QA-TEST"), ["%QA-TEST%"]);
});

test("%, _ and backslashes are matched as themselves, not as wildcards", () => {
  assert.deepEqual(searchPatterns("50% off_now"), ["%50\\%%", "%off\\_now%"]);
  assert.deepEqual(searchPatterns("a\\b"), ["%a\\\\b%"]);
});

test("at most six words, and nothing for a blank term", () => {
  assert.equal(searchPatterns("a b c d e f g h").length, 6);
  assert.deepEqual(searchPatterns("   "), []);
});
