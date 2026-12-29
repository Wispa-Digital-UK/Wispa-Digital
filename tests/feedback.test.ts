import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { averageRating, feedbackComments, givesGoAhead, roundProblem } from "@/lib/feedback";
import { feedbackSchema, hiringSettingsSchema, interviewSchema, offerSchema } from "@/lib/validations/hiring";

const form = { technical: "4.5", communication: "3", roleFit: "5", recommendation: "proceed", comments: "Clear answers." };

describe("interview feedback", () => {
  test("takes half points from 1 to 5, and nothing in between", () => {
    assert.equal(feedbackSchema.parse(form).technical, 4.5);
    for (const technical of ["4.3", "0.5", "5.5", ""]) assert.equal(feedbackSchema.safeParse({ ...form, technical }).success, false, technical);
  });

  test("shows the average of the three to one decimal", () => {
    assert.equal(averageRating({ technical: 4.5, communication: 3, roleFit: 5 }), 4.2);
    assert.equal(averageRating(null), null);
  });

  test("reads earlier strengths and concerns as one comment", () => {
    assert.equal(feedbackComments({ comments: null, strengths: "SQL", concerns: "Late" }), "Strengths: SQL\n\nConcerns: Late");
    assert.equal(feedbackComments({ comments: null, strengths: null, concerns: null }), null);
  });
});

describe("booking the next round", () => {
  test("needs someone to say Proceed and nobody to say Reject", () => {
    assert.equal(givesGoAhead(["proceed"]), true);
    assert.equal(givesGoAhead(["proceed", "reject"]), false);
    assert.equal(givesGoAhead(["consider"]), false);
  });

  test("says what is missing; the first round needs nothing", () => {
    assert.equal(roundProblem(1, []), null);
    assert.equal(roundProblem(2, ["proceed"]), null);
    assert.equal(roundProblem(2, []), "There is no feedback from round 1 yet.");
    assert.equal(roundProblem(3, ["reject"]), "Round 2 feedback doesn’t say Proceed.");
  });
});

test("a phone interview needs neither a link nor an address", () => {
  const phone = {
    requestKey: "7f1c0f4e-6a59-4b8e-9f43-0c1a2b3c4d5e",
    title: "Call",
    type: "screening",
    round: "1",
    participantIds: ["2b7e1c3a-0d4f-4c59-8a61-9e0f1a2b3c4d"],
    day: "2027-01-14",
    time: "10:00",
    duration: "30",
    timeZone: "Europe/London",
    provider: "phone",
    meetingUrl: "",
    send: "",
  };
  assert.equal(interviewSchema.safeParse(phone).success, true);
});

test("an offer needs a salary above nothing and a last day", () => {
  const offer = { salary: "90000", currency: "PKR", period: "month", joiningDate: "", expiresOn: "2027-01-10", note: "" };
  assert.equal(offerSchema.parse(offer).salary, 90000);
  assert.equal(offerSchema.safeParse({ ...offer, salary: "" }).success, false);
  assert.equal(offerSchema.safeParse({ ...offer, salary: "0" }).success, false);
  assert.equal(offerSchema.safeParse({ ...offer, expiresOn: "" }).success, false);
});

test("time limits are whole days of at least one", () => {
  const limits = { review: "2", shortlisted: "2", waitlist: "14", interview: "5", offer: "3", feedback: "1" };
  assert.deepEqual(hiringSettingsSchema.parse(limits), { limits: { review: 2, shortlisted: 2, waitlist: 14, interview: 5, offer: 3, feedback: 1 }, jobApproval: false });
  assert.equal(hiringSettingsSchema.safeParse({ ...limits, review: "0" }).success, false);
  assert.equal(hiringSettingsSchema.safeParse({ ...limits, review: "1.5" }).success, false);
});
