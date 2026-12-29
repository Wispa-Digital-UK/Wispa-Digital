import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { Window } from "happy-dom";
import { act, createElement, useState } from "react";
import type { Root } from "react-dom/client";
import { aiTraineeSetup } from "@/config/scoring";
import { changeSetup } from "@/lib/scoring-setup";

/* "Move up" and "Move down" on the scoring page. */
const window = new Window({ url: "http://localhost/admin/hiring/jobs/one/scoring" });
Object.assign(globalThis, { window, document: window.document, HTMLElement: window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });

describe("moving a category", () => {
  let root: Root;
  const names = () => [...document.querySelectorAll<HTMLInputElement>('input[id$="-category"]')].map((input) => input.value);
  const button = (label: string) => document.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
  const start = aiTraineeSetup.categories.map((category) => category.name);

  before(async () => {
    const { createRoot } = await import("react-dom/client");
    const { ScoringCategoryCard } = await import("@/components/admin/scoring/ScoringCategoryCard");
    function Cards() {
      const [setup, setSetup] = useState(aiTraineeSetup);
      return setup.categories.map((category) =>
        createElement(ScoringCategoryCard, { key: category.key, category, setup, problems: [], disabled: false, change: (change) => setSetup((now) => changeSetup(now, change)) }),
      );
    }
    const host = document.body.appendChild(document.createElement("div"));
    root = createRoot(host);
    await act(async () => root.render(createElement(Cards)));
  });

  after(async () => {
    await act(async () => root.unmount());
    await window.happyDOM.close();
  });

  test("the last one goes up one place with a press, and back down with another", async () => {
    const last = start.at(-1)!;
    assert.equal(button(`Move down: ${last}`).getAttribute("aria-disabled"), "true");
    await act(async () => button(`Move up: ${last}`).click());
    assert.deepEqual(names(), [...start.slice(0, -2), last, start.at(-2)!]);
    await act(async () => button(`Move down: ${last}`).click());
    assert.deepEqual(names(), start);
  });

  test("the first one can't go up", async () => {
    await act(async () => button(`Move up: ${start[0]}`).click());
    assert.deepEqual(names(), start);
  });
});
