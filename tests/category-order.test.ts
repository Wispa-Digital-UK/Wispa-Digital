import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { Window } from "happy-dom";
import { act, createElement, useState } from "react";
import type { Root } from "react-dom/client";
import { aiTraineeSetup } from "@/config/scoring";
import { changeSetup } from "@/lib/scoring-setup";

/* The drag handles on the scoring page, from the keyboard. */
const window = new Window({ url: "http://localhost/admin/hiring/jobs/one/scoring" });
Object.assign(globalThis, { window, document: window.document, HTMLElement: window.HTMLElement, matchMedia: window.matchMedia.bind(window), IS_REACT_ACT_ENVIRONMENT: true });

describe("moving a category", () => {
  let root: Root;
  const names = () => [...document.querySelectorAll<HTMLInputElement>('input[id$="-category"]')].map((input) => input.value);
  const handle = (name: string) => document.querySelector<HTMLButtonElement>(`button[aria-label="Reorder ${name}"]`)!;
  const press = (name: string, key: string) => act(async () => void handle(name).dispatchEvent(new window.KeyboardEvent("keydown", { key, bubbles: true }) as unknown as Event));
  const start = aiTraineeSetup.categories.map((category) => category.name);

  before(async () => {
    const { createRoot } = await import("react-dom/client");
    const { ScoringCategoryCard } = await import("@/components/admin/scoring/ScoringCategoryCard");
    const { useDragOrder } = await import("@/hooks/useDragOrder");
    function Cards() {
      const [setup, setSetup] = useState(aiTraineeSetup);
      const { listRef, handle } = useDragOrder<HTMLDivElement>({
        onMove: (from, to) => setSetup((now) => changeSetup(now, { type: "move-category", key: now.categories[from].key, by: to - from })),
      });
      const cards = setup.categories.map((category, index) =>
        createElement(ScoringCategoryCard, {
          key: category.key,
          category,
          setup,
          problems: [],
          handle: handle(index, category.name),
          disabled: false,
          change: (change) => setSetup((now) => changeSetup(now, change)),
        }),
      );
      return createElement("div", { ref: listRef }, cards);
    }
    const host = document.body.appendChild(document.createElement("div"));
    root = createRoot(host);
    await act(async () => root.render(createElement(Cards)));
  });

  after(async () => {
    await act(async () => root.unmount());
    await window.happyDOM.close();
  });

  test("the last one goes up one place with a press, keeps the keyboard, and goes back down with another", async () => {
    const last = start.at(-1)!;
    await press(last, "ArrowUp");
    assert.deepEqual(names(), [...start.slice(0, -2), last, start.at(-2)!]);
    assert.equal(document.activeElement, handle(last));
    await press(last, "ArrowDown");
    assert.deepEqual(names(), start);
  });

  test("the first one can't go up, nor the last one down", async () => {
    await press(start[0], "ArrowUp");
    await press(start.at(-1)!, "ArrowDown");
    assert.deepEqual(names(), start);
  });
});
