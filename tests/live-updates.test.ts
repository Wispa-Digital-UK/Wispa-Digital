import assert from "node:assert/strict";
import { test } from "node:test";
import { digestNotice } from "@/lib/progress-digest";
import { isStaleActionError } from "@/lib/stale-reload";
import { titleWithCount } from "@/lib/title-count";
import type { ProgressDigest } from "@/types/services";

const digest = (extra: Partial<ProgressDigest> = {}): ProgressDigest => ({
  projectId: "5929ec9f-e12e-4b52-9d38-fee8243a0b02",
  projectName: "QA-TEST shop",
  statusLabel: "In progress",
  progress: 60,
  dueDate: null,
  done: [],
  next: null,
  awaitingYou: [],
  meetings: [],
  ...extra,
});

test("the tab's title carries the unread count, and loses it at none", () => {
  assert.equal(titleWithCount("Messages", 3), "(3) Messages");
  assert.equal(titleWithCount("(3) Messages", 5), "(5) Messages", "a new count replaces the old one");
  assert.equal(titleWithCount("(5) Messages", 0), "Messages");
  assert.equal(titleWithCount("Messages", 250), "(99+) Messages");
  assert.equal(titleWithCount("(99+) Messages", 2), "(2) Messages");
  assert.equal(titleWithCount("(Draft) Notes", 0), "(Draft) Notes", "only a count in front is taken away");
});

test("the digest's portal notification says what was finished and what's next", () => {
  assert.equal(digestNotice(digest()), "In progress · 60% done");
  assert.equal(
    digestNotice(digest({ done: [{ title: "Design", description: "Homepage and inner pages" }, { title: "Copy", description: null }], next: { title: "Build", dueDate: null }, awaitingYou: ["Logo"] })),
    "In progress · 60% done · Finished: Design, Copy · Next: Build · 1 waiting for your review",
  );
  const long = digestNotice(digest({ done: Array.from({ length: 40 }, (_, index) => ({ title: `QA-TEST step ${index}`, description: null })) }));
  assert.ok(long.length <= 240 && long.endsWith("…"), "a long one is cut short for the toast");
});

test("only a gone Server Action counts as the site having been updated", () => {
  const gone = new Error("Server Action was not found on the server.");
  gone.name = "UnrecognizedActionError";
  assert.equal(isStaleActionError(gone), true);
  assert.equal(isStaleActionError(new Error("Failed to fetch")), false);
  assert.equal(isStaleActionError(null), false);
});
