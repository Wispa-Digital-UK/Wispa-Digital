import assert from "node:assert/strict";
import { test } from "node:test";
import { PASSWORD_MIN_LENGTH } from "@/config/passwords";
import { passwordStrength } from "@/lib/password-strength";

test("an empty box says nothing, and anything shorter than the minimum is too short", () => {
  assert.deepEqual(passwordStrength(""), { score: 0, label: "" });
  assert.equal(passwordStrength("Ab1!").score, 1);
  assert.match(passwordStrength("Ab1!").label, new RegExp(`at least ${PASSWORD_MIN_LENGTH}`));
});

test("one repeated character is weak however long it is", () => {
  assert.equal(passwordStrength("aaaaaaaaaaaaaaaaaaaa").score, 2);
});

test("length and a mix of characters make it stronger", () => {
  assert.equal(passwordStrength("bluebirdsky").score, 2, "lower case only");
  assert.equal(passwordStrength("Bluebird42x").score, 3, "three kinds");
  assert.equal(passwordStrength("Blue-bird-42-sky!").score, 4, "four kinds and long");
  assert.equal(passwordStrength("correct horse battery staple").score, 3, "a long passphrase");
});
