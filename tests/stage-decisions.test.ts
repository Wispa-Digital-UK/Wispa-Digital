import assert from "node:assert/strict";
import { after, before, beforeEach, describe, mock, test } from "node:test";
import { Window } from "happy-dom";
import { act, createElement, type ComponentProps, type FunctionComponent } from "react";
import type { Root } from "react-dom/client";
import { backStages, goesAgainst, goesBack, moveProblem, needsReason, nextStages } from "@/lib/decisions";
import type { ActionResult } from "@/types/actions";
import { APPLICATION_STATUSES, type ApplicationStatus } from "@/types/models/inbox";
import { SUGGESTIONS, type Suggestion } from "@/types/models/scoring";
import type { ToastExtra } from "@/types/ui";

/*
 * Deciding on someone from their profile: the stage buttons, the decision box and the question why, with the server
 * and the router mocked.
 */
const window = new Window({ url: "http://localhost/admin/hiring/applicants/ada" });
Object.assign(globalThis, { window, self: window, document: window.document, HTMLElement: window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });

const saves: { to: string; from?: string; reason?: string; done: (result: ActionResult) => void }[] = [];
const toasts: { message: string; tone?: string; extra?: ToastExtra }[] = [];

describe("when a move needs a reason", () => {
  test("rejecting always does; it goes against every suggestion but Reject and Please check", () => {
    for (const suggestion of [...SUGGESTIONS, null]) assert.ok(needsReason(suggestion, "new", "rejected"), `${suggestion}`);
    assert.deepEqual(SUGGESTIONS.filter((suggestion) => goesAgainst(suggestion, "new", "rejected")), ["accept", "waitlist", "over_experienced"]);
  });

  test("saying yes needs one only against the suggestion, and only once", () => {
    assert.deepEqual(SUGGESTIONS.filter((suggestion) => needsReason(suggestion, "new", "shortlisted")), ["waitlist", "over_experienced", "reject"]);
    assert.equal(needsReason("reject", "shortlisted", "interviewing"), false);
    assert.equal(needsReason("reject", "waitlist", "interviewing"), true);
    assert.equal(needsReason("accept", "new", "waitlist"), true);
    assert.equal(needsReason("waitlist", "new", "waitlist"), false);
    assert.equal(needsReason(null, "new", "shortlisted"), false);
  });

  test("going back to an earlier stage always does, whatever is suggested", () => {
    for (const suggestion of [...SUGGESTIONS, null]) for (const to of ["shortlisted", "waitlist", "new"] as const) assert.ok(needsReason(suggestion, "interviewing", to), `${suggestion} to ${to}`);
    assert.equal(goesBack("waitlist", "shortlisted"), false);
    assert.equal(goesBack("rejected", "new"), true, "reopening needs a reason");
    assert.equal(needsReason("accept", "interviewing", "selected"), false);
  });
});

describe("where someone can go", () => {
  test("each stage leads only where the workbook says", () => {
    const next = Object.fromEntries(APPLICATION_STATUSES.map((status) => [status, [...nextStages({ status, hired: false })]]));
    assert.deepEqual(next, {
      new: ["shortlisted", "waitlist", "rejected", "withdrawn"],
      shortlisted: ["interviewing", "rejected", "withdrawn"],
      waitlist: ["shortlisted", "rejected", "withdrawn"],
      interviewing: ["selected", "rejected", "withdrawn"],
      selected: ["rejected", "withdrawn"],
      rejected: ["talent_pool"],
      talent_pool: ["shortlisted"],
      withdrawn: [],
    });
  });

  test("moving back goes to earlier stages, or to where a closed application was", () => {
    assert.deepEqual(backStages({ status: "interviewing", cameFrom: null, hired: false }), ["new", "waitlist", "shortlisted"]);
    assert.deepEqual(backStages({ status: "withdrawn", cameFrom: "interviewing", hired: false }), ["interviewing"]);
    assert.deepEqual(backStages({ status: "rejected", cameFrom: null, hired: false }), ["new"]);
  });

  test("a move that isn't allowed is explained, and nobody moves once hired", () => {
    const place = { status: "new" as const, cameFrom: null, hired: false };
    assert.equal(moveProblem("Ada", place, "shortlisted"), null);
    assert.equal(moveProblem("Ada", place, "selected"), "Ada can’t go from New to Selected. From here they can go to Shortlisted, Waitlist, Rejected or Withdrawn.");
    assert.equal(moveProblem("Ada", { ...place, status: "selected", hired: true }, "withdrawn"), "Ada is hired, so their stage can’t change.");
  });
});

describe("deciding on the profile", () => {
  let root: Root | undefined;
  let host: HTMLElement;
  let render: (suggestion: Suggestion | null, status?: ApplicationStatus, hired?: boolean) => Promise<void>;

  const dialog = () => document.querySelector("dialog");
  const press = (label: string, within: ParentNode = document) =>
    act(async () => {
      const button = [...within.querySelectorAll("button")].find((item) => item.textContent?.trim() === label);
      assert.ok(button, `no “${label}” button`);
      button.click();
    });
  const pick = (stage: ApplicationStatus) => act(async () => host.querySelector<HTMLInputElement>(`input[value="${stage}"]`)!.click());
  const chosen = () => host.querySelector<HTMLInputElement>("input:checked")!.value;
  const answer = (at: number, result: ActionResult) => act(async () => saves[at].done(result));

  before(async () => {
    mock.module("next/navigation", { namedExports: { useRouter: () => ({ refresh: () => {}, push: () => {} }), usePathname: () => "/", useSearchParams: () => new URLSearchParams() } });
    mock.module("@/hooks/useToast", { namedExports: { useToast: () => (message: string, tone?: string, extra?: ToastExtra) => toasts.push({ message, tone, extra }) } });
    mock.module("@/app/admin/(shell)/hiring/applicants/actions", {
      namedExports: {
        setApplicationStatusAction: (_id: string, to: string, from?: string, reason?: string) => new Promise<ActionResult>((done) => saves.push({ to, from, reason, done })),
        undoStageAction: () => new Promise<ActionResult>((done) => saves.push({ to: "undo", done })),
      },
    });
    const { createRoot } = await import("react-dom/client");
    const { ApplicantStageProvider } = await import("@/components/admin/ats/ApplicantStageProvider");
    const { ScheduleLink } = await import("@/components/admin/ats/ScheduleLink");
    const { StagePicker } = await import("@/components/admin/ats/StagePicker");
    const { DecisionBox } = await import("@/components/admin/scoring/DecisionBox");
    const Provider = ApplicantStageProvider as FunctionComponent<Omit<ComponentProps<typeof ApplicantStageProvider>, "children">>;
    render = async (suggestion, status = "new", hired = false) => {
      if (root) await act(async () => root!.unmount());
      host = document.createElement("div");
      document.body.replaceChildren(host);
      root = createRoot(host);
      await act(async () =>
        root!.render(
          createElement(
            Provider,
            {
              application: { id: "ada", name: "Ada", status, suggestion, statusChangedAt: null, rejectedFrom: null, withdrawnFrom: null, hiringProgress: hired ? "hired" : null },
              canSchedule: true,
            },
            createElement(DecisionBox, { application: { score: 96, oldScoring: false }, match: null, canEdit: true, canDecide: true, nextHref: null }),
            createElement(StagePicker, { applicationId: "ada" }),
            createElement(ScheduleLink, { applicationId: "ada", booked: false }),
          ),
        ),
      );
    };
  });

  beforeEach(() => {
    saves.length = 0;
    toasts.length = 0;
  });

  after(async () => {
    await act(async () => root?.unmount());
    mock.reset();
    await window.happyDOM.close();
  });

  test("a stage button saves at once when it follows the suggestion", async () => {
    await render("accept");
    await pick("shortlisted");
    assert.equal(chosen(), "shortlisted");
    assert.equal(dialog(), null);
    assert.deepEqual(saves.map(({ to, reason }) => [to, reason]), [["shortlisted", undefined]]);
    await answer(0, { ok: true });
    assert.equal(chosen(), "shortlisted");
    assert.match(toasts[0].message, /Ada moved to Shortlisted/);
  });

  test("a stage button goes back when the save fails", async () => {
    await render("accept");
    await pick("shortlisted");
    await answer(0, { ok: false, message: "No." });
    assert.equal(chosen(), "new");
    assert.match(host.textContent ?? "", /No\./);
  });

  test("against the suggestion it asks why first, and saves the reason", async () => {
    await render("reject");
    await pick("shortlisted");
    assert.equal(saves.length, 0, "nothing is saved before the reason");
    assert.equal(chosen(), "new");
    assert.match(dialog()?.textContent ?? "", /goes against the suggestion/);
    await press("Move to Shortlisted", dialog()!);
    assert.equal(saves.length, 0, "an empty reason isn't taken");
    assert.match(dialog()?.textContent ?? "", /Choose or write a reason/);
    await press("Strong projects", dialog()!);
    await press("Move to Shortlisted", dialog()!);
    assert.deepEqual(saves.map(({ to, reason }) => [to, reason]), [["shortlisted", "Strong projects"]]);
    await answer(0, { ok: true });
    assert.equal(dialog(), null);
    assert.equal(chosen(), "shortlisted");
  });

  test("cancelling the question changes nothing", async () => {
    await render("accept");
    await press("Waitlist", host);
    await press("Cancel", dialog()!);
    assert.equal(dialog(), null);
    assert.equal(saves.length, 0);
    assert.equal(chosen(), "new");
  });

  test("rejecting asks why even when suggested, sends nothing, and offers the email afterwards", async () => {
    await render("reject");
    await press("Reject", host);
    assert.match(dialog()?.textContent ?? "", /No email is sent/);
    await press("Position filled", dialog()!);
    await press("Reject", dialog()!);
    await answer(0, { ok: true });
    assert.equal(toasts[0].message, "Ada rejected. No email was sent.");
    assert.deepEqual(toasts[0].extra?.actions?.map((action) => action.label), ["Undo", "Write a rejection email"]);
  });

  test("when the suggestion changed meanwhile, the server's refusal opens the question", async () => {
    await render(null);
    await pick("shortlisted");
    await answer(0, { ok: false, message: "This goes against the suggestion for Ada. Say why.", fieldErrors: { reason: ["Say why."] } });
    assert.ok(dialog());
    assert.equal(chosen(), "new");
    assert.equal(toasts.length, 0);
  });

  test("Rejected in the Stage card asks why too", async () => {
    for (const suggestion of ["reject", "accept", null] as const) {
      await render(suggestion, "interviewing");
      await pick("rejected");
      assert.equal(saves.length, 0, "nothing is saved before the reason");
      await press("Reject", dialog()!);
      assert.match(dialog()?.textContent ?? "", /Choose or write a reason/);
      assert.equal(saves.length, 0);
      await press("Cancel", dialog()!);
      assert.equal(chosen(), "interviewing");
    }
  });

  test("a second click while a move is being saved does nothing", async () => {
    await render("waitlist");
    await press("Waitlist", host);
    await act(async () => host.querySelector<HTMLInputElement>('input[value="rejected"]')!.click());
    await press("Reject", host);
    assert.equal(dialog(), null);
    assert.deepEqual(saves.map((save) => save.to), ["waitlist"]);
    await answer(0, { ok: true });
    assert.equal(chosen(), "waitlist");
  });

  test("the buttons and what is above them stay the same through every stage", async () => {
    // What decides where the buttons sit: the text above them, their order and the room each one keeps.
    const layout = () => {
      const box = host.querySelector('section[aria-label="Decision"]')!;
      const row = box.querySelector("button")!.parentElement!;
      return [box.firstElementChild!.textContent, [...row.querySelectorAll("button")].map((button) => button.className.match(/min-w-\d+/)?.[0]), row.lastElementChild!.className.match(/min-h-\d+/)?.[0]];
    };
    await render("waitlist", "new");
    const first = layout();
    assert.deepEqual(first[1], ["min-w-32", "min-w-36", "min-w-28"]);
    for (const status of APPLICATION_STATUSES) {
      await render("waitlist", status);
      assert.deepEqual(layout(), first, status);
    }
  });

  test("Schedule interview keeps its place when it can't be used, and says why", async () => {
    const schedule = () => [...host.querySelectorAll('a, [role="link"]')].find((item) => item.textContent?.includes("Schedule interview"));
    for (const status of APPLICATION_STATUSES) {
      await render("reject", status);
      assert.match(schedule()?.className ?? "", /min-w-40/, status);
      assert.equal(schedule()?.getAttribute("aria-disabled") ?? null, ["new", "waitlist", "rejected", "talent_pool", "withdrawn"].includes(status) ? "true" : null, status);
    }
    await render("reject", "rejected");
    assert.match(schedule()?.textContent ?? "", /Move them back first/);
  });

  test("the decision box offers only next steps in every stage, and the Stage card says the rule", async () => {
    for (const status of APPLICATION_STATUSES) {
      await render(null, status);
      const box = (label: RegExp) => [...host.querySelectorAll("button")].find((button) => label.test(button.textContent?.trim() ?? ""))!.disabled;
      assert.equal(box(/^Shortlist/), !nextStages({ status, hired: false }).includes("shortlisted"), `Shortlist in ${status}`);
      assert.equal(box(/waitlist$/i), !nextStages({ status, hired: false }).includes("waitlist"), `Waitlist in ${status}`);
      assert.equal(box(/^Reject/), !nextStages({ status, hired: false }).includes("rejected"), `Reject in ${status}`);
      assert.match(host.querySelector("fieldset")!.textContent ?? "", /moving back or going against the suggestion asks for a reason/);
    }
  });

  test("moving back from Interviewing asks why", async () => {
    await render("waitlist", "interviewing");
    await pick("waitlist");
    assert.match(dialog()?.textContent ?? "", /back to an earlier stage/);
    await press("Need to ask them something first", dialog()!);
    await press("Move to Waitlist", dialog()!);
    assert.deepEqual(saves.map(({ to, reason }) => [to, reason]), [["waitlist", "Need to ask them something first"]]);
    await answer(0, { ok: true });
  });

  test("someone hired has nowhere to go", async () => {
    await render("accept", "selected", true);
    assert.deepEqual([...host.querySelectorAll("fieldset input")].map((input) => input.getAttribute("value")), ["selected"]);
    assert.match(host.querySelector("fieldset")!.textContent ?? "", /They are hired/);
  });

  test("the box says it is only a suggestion", async () => {
    await render("accept");
    assert.match(host.textContent ?? "", /Suggested: Accept \(96 of 100\)/);
  });
});
