import assert from "node:assert/strict";
import { test } from "node:test";
import { formatDate } from "@/lib/dates";
import { clampPercent, daysUntil, deliverableStep, dueClause, dueLabel, dueSoon, eventSentence, milestoneStage, newestApproved, projectHeadline } from "@/lib/portal-story";
import type { ClientDeliverable, ClientMilestone } from "@/types/models/portal";

const NOW = Date.parse("2026-12-23T15:30:00Z");

const step = (id: string, completedAt: string | null = null): ClientMilestone => ({ id, title: `QA-TEST ${id}`, description: null, dueDate: null, completedAt });

test("dates count in whole days from today, and a week away or less is soon", () => {
  assert.equal(daysUntil("2026-12-23", NOW), 0);
  assert.equal(daysUntil("2026-12-24", NOW), 1);
  assert.equal(daysUntil("2026-12-20", NOW), -3);
  assert.equal(dueSoon("2026-12-30", NOW), true, "seven days away");
  assert.equal(dueSoon("2026-12-31", NOW), false);
  assert.equal(dueSoon("2026-12-01", NOW), true, "already past");
  assert.equal(dueSoon(null, NOW), false);
});

test("a due date reads as today, tomorrow, a date, or that it was due", () => {
  assert.equal(dueLabel("2026-12-23", NOW), "Due today");
  assert.equal(dueLabel("2026-12-24", NOW), "Due tomorrow");
  assert.equal(dueLabel("2027-01-15", NOW), `Due ${formatDate("2027-01-15")}`);
  assert.equal(dueLabel("2026-12-20", NOW), `Was due ${formatDate("2026-12-20")}`);
  assert.equal(dueClause("2027-01-15", NOW), `due ${formatDate("2027-01-15")}`, "inside a sentence the month keeps its capital");
  assert.equal(dueClause("2026-12-24", NOW), "due tomorrow");
});

test("a milestone is done, in progress when it's the first one left, or coming up", () => {
  assert.equal(milestoneStage(step("a", "2026-12-01T10:00:00Z"), "b"), "done");
  assert.equal(milestoneStage(step("b"), "b"), "current");
  assert.equal(milestoneStage(step("c"), "b"), "upcoming");
});

test("the headline says what matters to the client first, in plain words", () => {
  const base = { status: "active" as const, progress: 40, current: null, waiting: [] };
  assert.match(projectHeadline({ ...base, status: "completed" }), /^All done/);
  assert.match(projectHeadline({ ...base, status: "on_hold" }), /paused/);
  assert.match(projectHeadline({ ...base, waiting: [{ title: "Logo" }] }), /waiting for your review of “Logo”/);
  assert.match(projectHeadline({ ...base, waiting: [{ title: "Logo" }, { title: "Homepage" }] }), /^2 pieces of work are waiting/);
  assert.equal(projectHeadline({ ...base, current: { title: "Design", dueDate: "2027-01-15" } }), `We're working on “Design”, due ${formatDate("2027-01-15")}.`);
  assert.equal(projectHeadline({ ...base, current: { title: "Design", dueDate: null } }), `We're working on “Design”.`);
  assert.match(projectHeadline({ ...base, status: "planning" }), /planning/);
  assert.equal(projectHeadline(base), "Work is under way: 40% done so far.");
  assert.doesNotMatch(projectHeadline({ ...base, waiting: [{ title: "Logo" }] }), /backlog|sprint|QA|budget|cost/i, "no team words");
});

test("each event is one sentence about who did what", () => {
  assert.equal(eventSentence({ kind: "deliverable_ready", title: "Logo" }), "We shared “Logo” for your review");
  assert.equal(eventSentence({ kind: "deliverable_approved", title: "Logo" }), "You approved “Logo”");
  assert.equal(eventSentence({ kind: "changes_requested", title: "Logo" }), "You asked for changes to “Logo”");
  assert.equal(eventSentence({ kind: "milestone_done", title: "Design" }), "We finished “Design”");
  assert.equal(eventSentence({ kind: "document_shared", title: "Brief" }), "We shared the file “Brief”");
  assert.equal(eventSentence({ kind: "document_shared_by_you", title: "Brief" }), "You shared the file “Brief”");
});

test("progress is a whole percentage between 0 and 100", () => {
  assert.equal(clampPercent(42.6), 43);
  assert.equal(clampPercent(-5), 0);
  assert.equal(clampPercent(140), 100);
});

test("a deliverable's step: made (or changed) by us, then the client's review, then approved", () => {
  assert.equal(deliverableStep("in_progress"), 0);
  assert.equal(deliverableStep("changes_requested"), 0, "changes go back to us");
  assert.equal(deliverableStep("awaiting_approval"), 1);
  assert.equal(deliverableStep("approved"), 2);
});

test("the approved list keeps only approved work, the latest signed off first", () => {
  const item = (id: string, status: ClientDeliverable["status"], approvedAt: string | null) => ({ id, status, approvedAt }) as ClientDeliverable;
  const list = [item("a", "approved", "2026-12-01T10:00:00.000Z"), item("b", "in_progress", null), item("c", "approved", "2026-12-20T10:00:00.000Z"), item("d", "approved", null)];
  assert.deepEqual(newestApproved(list).map((deliverable) => deliverable.id), ["c", "a", "d"]);
});
