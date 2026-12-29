import assert from "node:assert/strict";
import { after, before, beforeEach, describe, mock, test } from "node:test";
import { Window } from "happy-dom";
import { act, createElement, type ComponentProps, type FunctionComponent } from "react";
import type { Root } from "react-dom/client";
import type { ActionResult } from "@/types/actions";
import type { ToastExtra } from "@/types/ui";

/*
 * Shortlisting from a list of cards, with the server and the router mocked: nothing reaches a database.
 */
const window = new Window({ url: "http://localhost/admin/hiring/filtered" });
Object.assign(globalThis, { window, document: window.document, IS_REACT_ACT_ENVIRONMENT: true });

const saves: { id: string; to: string; from?: string; done: (result: ActionResult) => void }[] = [];
const toasts: { message: string; tone?: string; extra?: ToastExtra }[] = [];
const refresh = mock.fn();

describe("shortlisting from a card", () => {
  let root: Root;
  let host: HTMLElement;
  let render: () => Promise<void>;
  const card = (name: string) => host.querySelector(`[data-name="${name}"]`)!;
  const button = (name: string) => card(name).querySelector("button")!;
  const click = (name: string) => act(async () => button(name).click());
  const answer = (at: number, result: ActionResult) => act(async () => saves[at].done(result));

  before(async () => {
    mock.module("next/navigation", { namedExports: { useRouter: () => ({ refresh }) } });
    mock.module("@/hooks/useToast", { namedExports: { useToast: () => (message: string, tone?: string, extra?: ToastExtra) => toasts.push({ message, tone, extra }) } });
    mock.module("@/app/admin/(shell)/hiring/applicants/actions", {
      namedExports: {
        setApplicationStatusAction: (id: string, to: string, from?: string) => new Promise<ActionResult>((done) => saves.push({ id, to, from, done })),
        undoStageAction: (id: string) => new Promise<ActionResult>((done) => saves.push({ id, to: "undo", done })),
      },
    });
    const { createRoot } = await import("react-dom/client");
    const { ApplicantStageProvider } = await import("@/components/admin/ats/ApplicantStageProvider");
    const { StageLabel } = await import("@/components/admin/ats/StageLabel");
    const { ShortlistButton } = await import("@/components/admin/screening/ShortlistButton");
    const Provider = ApplicantStageProvider as FunctionComponent<Omit<ComponentProps<typeof ApplicantStageProvider>, "children">>;
    render = async () => {
      if (root) await act(async () => root.unmount());
      host = document.createElement("div");
      document.body.replaceChildren(host);
      root = createRoot(host);
      const cards = ["Ada", "Grace"].map((name) =>
        createElement(
          Provider,
          {
            key: name,
            application: { id: name.toLowerCase(), name, status: "new", suggestion: null, statusChangedAt: null, rejectedFrom: null, withdrawnFrom: null, hiringProgress: null },
            canSchedule: true,
            stay: true,
          },
          createElement("div", { "data-name": name }, createElement(StageLabel), createElement(ShortlistButton)),
        ),
      );
      await act(async () => root.render(cards));
    };
  });

  beforeEach(async () => {
    saves.length = 0;
    toasts.length = 0;
    refresh.mock.resetCalls();
    await render();
  });

  after(async () => {
    await act(async () => root.unmount());
    mock.reset();
    await window.happyDOM.close();
  });

  test("a double-click shortlists one person, once, and nobody moves", async () => {
    await act(async () => {
      button("Ada").click();
      button("Ada").click();
    });
    await click("Ada");
    assert.deepEqual(saves.map(({ id, to, from }) => [id, to, from]), [["ada", "shortlisted", "new"]]);
    assert.equal(button("Ada").disabled, true, "can't be pressed while it saves");

    await answer(0, { ok: true });
    await click("Ada");
    assert.equal(saves.length, 1);
    assert.equal(button("Ada").textContent?.trim(), "Shortlisted");
    assert.equal(button("Ada").disabled, true);
    assert.deepEqual([...host.querySelectorAll("[data-name]")].map((item) => item.getAttribute("data-name")), ["Ada", "Grace"]);
    assert.equal(button("Grace").textContent?.trim(), "Shortlist");
    assert.equal(refresh.mock.callCount(), 0, "the list isn't read again, so it can't be sorted again");
  });

  test("a failed save puts the label and the button back, and says so", async () => {
    await click("Ada");
    assert.match(card("Ada").textContent ?? "", /^Shortlisted/);
    await answer(0, { ok: false, message: "No." });
    assert.match(card("Ada").textContent ?? "", /^New/);
    assert.equal(button("Ada").textContent?.trim(), "Shortlist");
    assert.equal(button("Ada").disabled, false);
    assert.deepEqual(toasts.map(({ message, tone }) => [message, tone]), [["No.", "error"]]);
  });

  test("the message offers Undo, which takes the move back, and the interview form", async () => {
    await click("Ada");
    await answer(0, { ok: true });
    const [{ message, extra }] = toasts;
    assert.equal(message, "Ada moved to Shortlisted");
    const [undo, schedule] = extra?.actions ?? [];
    assert.deepEqual(schedule, { label: "Schedule interview", href: "/admin/hiring/interviews/new?application=ada" });
    assert.ok("onSelect" in undo);
    await act(async () => undo.onSelect());
    assert.deepEqual([saves[1].id, saves[1].to], ["ada", "undo"]);
    await answer(1, { ok: true });
    assert.match(card("Ada").textContent ?? "", /^New/);
    assert.equal(button("Ada").disabled, false);
  });
});
