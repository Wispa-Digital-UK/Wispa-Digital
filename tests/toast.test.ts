import assert from "node:assert/strict";
import { after, before, beforeEach, describe, mock, test } from "node:test";
import { Window } from "happy-dom";
import { act, createElement } from "react";
import type { Root } from "react-dom/client";
import { compareProblem } from "@/lib/hiring";
import type { ShowToast } from "@/types/ui";

/* How long a message with Undo stays, and when people can be compared. */
const window = new Window({ url: "http://localhost/admin" });
Object.assign(globalThis, { window, document: window.document, HTMLElement: window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });

describe("the message with Undo", () => {
  let root: Root;
  let show: ShowToast;
  const shown = () => document.querySelector("li") !== null;
  const wait = (ms: number) => act(async () => mock.timers.tick(ms));
  const point = (type: string, pointerType: string) =>
    act(async () => {
      const event = new window.Event(type, { bubbles: true });
      Object.assign(event, { pointerType, relatedTarget: null });
      document.querySelector("li")!.dispatchEvent(event as unknown as Event);
    });

  before(async () => {
    window.setTimeout = ((work: () => void, ms: number) => setTimeout(work, ms)) as never;
    window.clearTimeout = ((timer: NodeJS.Timeout) => clearTimeout(timer)) as never;
    const { createRoot } = await import("react-dom/client");
    const { ToastProvider } = await import("@/components/admin/toast/ToastProvider");
    const { useToast } = await import("@/hooks/useToast");
    const Grab = () => {
      show = useToast();
      return null;
    };
    const host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    await act(async () => root.render(createElement(ToastProvider, null, createElement(Grab))));
  });

  beforeEach(() => mock.timers.enable({ apis: ["setTimeout"] }));
  const withUndo = () => act(async () => show("Ada moved to Waitlist", "success", { actions: [{ label: "Undo", onSelect: () => {} }] }));

  after(async () => {
    mock.timers.reset();
    await act(async () => root.unmount());
    await window.happyDOM.close();
  });

  test("stays for 10 seconds at least, then goes", async () => {
    await withUndo();
    await wait(10_000);
    assert.ok(shown());
    await wait(3_000);
    assert.ok(!shown());
    mock.timers.reset();
  });

  test("stays while the mouse is over it, and starts again after", async () => {
    await withUndo();
    await wait(9_000);
    await point("pointerover", "mouse");
    await wait(60_000);
    assert.ok(shown());
    await point("pointerout", "mouse");
    await wait(10_000);
    assert.ok(shown());
    await wait(3_000);
    assert.ok(!shown());
    mock.timers.reset();
  });
});

describe("comparing people", () => {
  const person = (name: string, values = {}) => ({ name, jobId: "one", score: 80, oldScoring: false, ...values });
  test("needs 2 to 4 people of one job, all with the job's own scoring", () => {
    assert.equal(compareProblem([person("Ada"), person("Ben")]), null);
    assert.match(compareProblem([person("Ada")]) ?? "", /Pick 2 to 4/);
    assert.match(compareProblem([person("Ada"), person("Ben", { jobId: "two" })]) ?? "", /one job/);
    assert.match(compareProblem([person("Ada", { oldScoring: true }), person("Ben")]) ?? "", /^Ada has an old score/);
    assert.match(compareProblem([person("Ada", { score: null }), person("Ben", { score: null })]) ?? "", /^Ada and Ben have no score yet/);
  });
});
