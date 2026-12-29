import assert from "node:assert/strict";
import { describe, mock, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ApplicantInterviews } from "@/components/admin/hiring/ApplicantInterviews";
import { interviewStep, lastHeld } from "@/lib/interviews";
import type { Interview } from "@/types/models/hiring";

/* What an applicant's profile says about their interviews: to book, coming up, or over and waiting for feedback. */
const NOW = new Date("2026-12-29T12:00:00Z");
const ME = "me";

const interview = (values: Partial<Interview> & { hours: number }): Interview => {
  const { hours, ...rest } = values;
  const startsAt = new Date(NOW.getTime() + hours * 3_600_000);
  return {
    id: `at${hours}`,
    title: "First interview",
    round: 1,
    type: "video",
    provider: "google_meet",
    status: "scheduled",
    confirmation: "pending",
    startsAt,
    endsAt: new Date(startsAt.getTime() + 1_800_000),
    participants: [{ id: ME, name: "Hina", submitted: false }],
    feedbackCount: 0,
    ...rest,
  } as Interview;
};

const render = (interviews: Interview[], status: "interviewing" | "selected" = "interviewing", actorId = ME) => {
  mock.timers.enable({ apis: ["Date"], now: NOW });
  try {
    return renderToStaticMarkup(createElement(ApplicantInterviews, { applicationId: "ada", status, interviews, actorId, canSchedule: true }));
  } finally {
    mock.timers.reset();
  }
};

describe("what an applicant's interviews need next", () => {
  test("nothing booked, or only a cancelled one: book it", () => {
    assert.equal(interviewStep([], NOW), "book");
    assert.equal(interviewStep([interview({ hours: -3, status: "cancelled" })], NOW), "book");
    assert.match(render([]), /nothing is booked yet[^]*Book the interview/);
  });

  test("a finished interview asks for feedback, never to book it again", () => {
    const html = render([interview({ hours: -3 })]);
    assert.equal(interviewStep([interview({ hours: -3 })], NOW), "feedback");
    assert.match(html, /Interview finished: add feedback/);
    assert.match(html, /href="\/admin\/hiring\/interviews\/at-3"[^>]*>[^]*Add feedback/);
    assert.doesNotMatch(html, /nothing is booked|Book the interview/);
  });

  test("so does one marked as done; someone who wasn't on it can only open it", () => {
    const html = render([interview({ hours: -3, status: "completed" })], "interviewing", "someone-else");
    assert.match(html, /Interview finished: add feedback/);
    assert.match(html, /Open the interview/);
    assert.equal(interviewStep([interview({ hours: -3, status: "completed", participants: [] })], NOW), "decide", "nobody could leave any");
  });

  test("with the feedback in, it is time to decide", () => {
    assert.match(render([interview({ hours: -3, status: "completed", feedbackCount: 1 })]), /Decide, or book another round/);
  });

  test("one still to come, or going on now, is just coming up", () => {
    assert.match(render([interview({ hours: -30 }), interview({ hours: 4 })]), /1 coming up/);
    assert.equal(interviewStep([interview({ hours: -0.25 })], NOW), "booked");
    assert.equal(lastHeld([interview({ hours: -30 }), interview({ hours: 4 })], NOW), null);
  });

  test("the newest round counts", () => {
    const rounds = [interview({ hours: -3 }), interview({ hours: -90, status: "completed", feedbackCount: 1 })];
    assert.equal(interviewStep(rounds, NOW), "feedback");
    assert.equal(lastHeld(rounds.toReversed(), NOW)?.id, "at-3");
  });

  test("nothing is asked once they are decided on", () => {
    assert.doesNotMatch(render([interview({ hours: -3 })], "selected"), /Interview finished|Book/);
  });
});
