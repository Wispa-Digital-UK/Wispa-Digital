import assert from "node:assert/strict";
import { after, before, describe, mock, test } from "node:test";
import { Window } from "happy-dom";
import { act, createElement } from "react";
import type { Root } from "react-dom/client";
import { aiTraineeSetup } from "@/config/scoring";
import { setupFromCriteria } from "@/lib/scoring-setup";
import type { ActionResult } from "@/types/actions";
import type { ScoringSetup } from "@/types/models/scoring";
import type { ScoringPreview } from "@/types/scoring";

/* The question before a setup is approved: what it would suggest for the CVs already here. */
const window = new Window({ url: "http://localhost/admin/hiring/jobs/one/scoring" });
Object.assign(globalThis, { window, document: window.document, HTMLElement: window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });

describe("approving a setup", () => {
  let root: Root;
  let approved = 0;
  let answer: (result: ActionResult<ScoringPreview>) => Promise<void>;
  let open: (setup: ScoringSetup) => Promise<void>;
  const text = () => document.body.textContent ?? "";
  const button = (label: string) => [...document.querySelectorAll("button")].find((item) => item.textContent === label);
  const counts = { accept: 0, waitlist: 0, over_experienced: 0, reject: 0, check: 0 };

  before(async () => {
    let done: (result: ActionResult<ScoringPreview>) => void;
    mock.module("@/app/admin/(shell)/hiring/jobs/[id]/scoring/actions", { namedExports: { previewScoringAction: () => new Promise<ActionResult<ScoringPreview>>((resolve) => (done = resolve)) } });
    answer = (result) => act(async () => done(result));
    const { createRoot } = await import("react-dom/client");
    const { ApproveScoringDialog } = await import("@/components/admin/scoring/ApproveScoringDialog");
    open = async (setup) => {
      if (root) await act(async () => root.unmount());
      const host = document.createElement("div");
      document.body.replaceChildren(host);
      root = createRoot(host);
      await act(async () => root.render(createElement(ApproveScoringDialog, { jobId: "one", setup, pending: false, onCancel: () => {}, onApprove: () => (approved += 1) })));
    };
  });

  after(async () => {
    await act(async () => root.unmount());
    mock.reset();
    await window.happyDOM.close();
  });

  test("waits for the preview, then warns when everyone would be rejected", async () => {
    await open(aiTraineeSetup);
    assert.match(text(), /Reading the CVs/);
    assert.equal(button("Approve scoring")?.disabled, true);
    await answer({ ok: true, data: { counts: { ...counts, reject: 3 }, checked: 3, unread: 0, total: 3 } });
    assert.match(text(), /3 CVs: 0 Accept, 0 Waitlist, 3 Suggested reject/);
    assert.match(text(), /Everyone would be suggested for Reject/);
    assert.match(text(), /Must-haves: Python/);
    await act(async () => button("Approve anyway")!.click());
    assert.equal(approved, 1);
  });

  test("doesn't warn when only some would be, and says how many it looked at", async () => {
    await open(setupFromCriteria({ requiredSkills: ["Shopify"], preferredSkills: [] }));
    await answer({ ok: true, data: { counts: { ...counts, accept: 30, reject: 9 }, checked: 39, unread: 1, total: 120 } });
    assert.match(text(), /39 CVs: 30 Accept, 0 Waitlist, 9 Suggested reject/);
    assert.doesNotMatch(text(), /Everyone would be/);
    assert.match(text(), /newest 40 of 120/);
    assert.match(text(), /No skill is ticked as a must-have/);
    assert.equal(button("Approve scoring")?.disabled, false);
  });

  test("a preview that fails doesn't stand in the way", async () => {
    await open(aiTraineeSetup);
    await answer({ ok: false, message: "Try again." });
    assert.match(text(), /couldn’t be made/);
    assert.equal(button("Approve scoring")?.disabled, false);
  });
});
