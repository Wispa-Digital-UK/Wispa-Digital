import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { monthDays, recentMonths, zonedParts, zonedTimeToUtc } from "@/lib/dates";
import { fillTemplate, firstName, unknownPlaceholders } from "@/lib/hr-email-templates";
import { addDays, durationLabel, hasStarted, interviewPhase, interviewTemplateValues, interviewWindow, isComingUp, namesList, weekStart } from "@/lib/interviews";
import { interviewSchema, rescheduleSchema } from "@/lib/validations/hiring";
import type { InterviewForEmail } from "@/types/hiring";

describe("zonedTimeToUtc", () => {
  test("reads a time on London's clocks in winter and in summer", () => {
    assert.equal(zonedTimeToUtc("2027-01-14", "10:00", "Europe/London")?.toISOString(), "2027-01-14T10:00:00.000Z");
    assert.equal(zonedTimeToUtc("2027-07-14", "10:00", "Europe/London")?.toISOString(), "2027-07-14T09:00:00.000Z");
  });

  test("reads Karachi time, which has no clock changes", () => {
    assert.equal(zonedTimeToUtc("2027-01-14", "15:00", "Asia/Karachi")?.toISOString(), "2027-01-14T10:00:00.000Z");
  });

  test("turns back into the same day and time", () => {
    const moment = zonedTimeToUtc("2027-03-28", "14:30", "Europe/London")!;
    assert.deepEqual(zonedParts(moment, "Europe/London"), { day: "2027-03-28", time: "14:30" });
  });

  test("refuses days, times and zones that are not real", () => {
    assert.equal(zonedTimeToUtc("2027-13-01", "10:00", "Europe/London"), null);
    assert.equal(zonedTimeToUtc("2027-01-14", "25:00", "Europe/London"), null);
    assert.equal(zonedTimeToUtc("2027-01-14", "10:00", "Mars/Olympus"), null);
  });
});

describe("coming up", () => {
  const startsAt = zonedTimeToUtc("2027-01-14", "15:00", "Asia/Karachi")!;
  const interview = { status: "scheduled" as const, startsAt, endsAt: new Date(startsAt.getTime() + 45 * 60_000) };
  const at = (time: string, zone: string) => zonedTimeToUtc("2027-01-14", time, zone)!;

  test("an interview is over once its end has passed, whatever zone it is read in", () => {
    assert.equal(interviewPhase(interview, at("09:59", "Europe/London")), "upcoming");
    assert.equal(interviewPhase(interview, at("10:00", "Europe/London")), "running");
    assert.equal(interviewPhase(interview, at("15:46", "Asia/Karachi")), "finished");
    assert.deepEqual([at("14:00", "Asia/Karachi"), at("15:10", "Asia/Karachi"), at("16:00", "Asia/Karachi")].map((now) => isComingUp(interview, now)), [true, true, false]);
  });

  test("a cancelled or completed one never comes up", () => {
    for (const status of ["cancelled", "completed"] as const) assert.equal(isComingUp({ ...interview, status }, at("09:00", "Europe/London")), false);
  });
});

describe("months", () => {
  test("know their last day, leap years included", () => {
    assert.deepEqual(monthDays("2026-12"), { from: "2026-12-01", to: "2026-12-31" });
    assert.equal(monthDays("2028-02").to, "2028-02-29");
    assert.equal(monthDays("2027-02").to, "2027-02-28");
  });

  test("count back across the turn of the year, newest first", () => {
    assert.deepEqual(recentMonths("2027-02-28", 4), ["2027-02", "2027-01", "2026-12", "2026-11"]);
    assert.deepEqual(recentMonths("2026-12-31", 2), ["2026-12", "2026-11"]);
  });
});

describe("interview times", () => {
  test("a window ends its length after it starts", () => {
    const slot = interviewWindow("2027-01-14", "10:00", 45, "Europe/London")!;
    assert.equal(slot.endsAt.getTime() - slot.startsAt.getTime(), 45 * 60_000);
    assert.equal(interviewWindow("2027-02-30", "10:00", 45, "Europe/London"), null);
  });

  test("lengths read naturally", () => {
    assert.equal(durationLabel(45), "45 minutes");
    assert.equal(durationLabel(60), "1 hour");
    assert.equal(durationLabel(90), "1 hour 30 minutes");
    assert.equal(durationLabel(121), "2 hours 1 minute");
  });

  test("names are joined the way a person writes them", () => {
    assert.equal(namesList([]), "");
    assert.equal(namesList(["Ana"]), "Ana");
    assert.equal(namesList(["Ana", "Sam"]), "Ana and Sam");
    assert.equal(namesList(["Ana", "Sam", "Lee"]), "Ana, Sam and Lee");
  });

  test("days move across month and year ends", () => {
    assert.equal(addDays("2026-12-31", 1), "2027-01-01");
    assert.equal(addDays("2027-03-01", -1), "2027-02-28");
  });

  test("a week starts on Monday, Sunday included", () => {
    assert.equal(weekStart("2027-01-14"), "2027-01-11");
    assert.equal(weekStart("2027-01-11"), "2027-01-11");
    assert.equal(weekStart("2027-01-17"), "2027-01-11");
  });

  test("an interview has started from its start time on", () => {
    const startsAt = new Date("2027-01-14T10:00:00Z");
    assert.equal(hasStarted(startsAt, new Date("2027-01-14T09:59:59Z")), false);
    assert.equal(hasStarted(startsAt, startsAt), true);
  });
});

describe("interview email placeholders", () => {
  const interview: InterviewForEmail = {
    title: "Design interview",
    round: 2,
    startsAt: new Date("2027-01-14T10:00:00Z"),
    endsAt: new Date("2027-01-14T10:45:00Z"),
    timeZone: "Asia/Karachi",
    provider: "google_meet",
    meetingUrl: "https://meet.google.com/abc-defg-hij",
    location: null,
    instructions: null,
  };

  test("are shown in the zone the interview was planned in", () => {
    const values = interviewTemplateValues(interview, ["Ana", "Sam"]);
    assert.equal(values.interview_date, "Thursday, 14 January 2027");
    assert.equal(values.interview_time, "15:00 to 15:45");
    assert.equal(values.time_zone, "PKT");
    assert.equal(values.duration, "45 minutes");
    assert.equal(values.interviewers, "Ana and Sam");
    assert.equal(values.round, "2");
    assert.equal(values.meeting_link, interview.meetingUrl);
  });

  test("give the address in place of a link for an in-person interview", () => {
    const values = interviewTemplateValues({ ...interview, provider: "in_person", meetingUrl: null, location: "12 King St" }, []);
    assert.equal(values.meeting_link, "12 King St");
  });
});

describe("fillTemplate", () => {
  test("fills placeholders, spaces or not", () => {
    assert.equal(fillTemplate("Hi {{first_name}}, about {{ job_title }}.", { first_name: "Sara", job_title: "Designer" }), "Hi Sara, about Designer.");
  });

  test("drops a line whose placeholders are all empty, and collapses the gap", () => {
    const text = "When: {{interview_date}}\nLink: {{meeting_link}}\n\n\n\nThanks";
    assert.equal(fillTemplate(text, { interview_date: "Thursday" }), "When: Thursday\n\nThanks");
  });

  test("keeps a line with words of its own around an empty placeholder", () => {
    assert.equal(fillTemplate("Notes for you {{instructions}} below", {}), "Notes for you  below");
  });

  test("leaves an unknown placeholder as typed, and the editor can name it", () => {
    assert.equal(fillTemplate("Hi {{nickname}}", {}), "Hi {{nickname}}");
    assert.deepEqual(unknownPlaceholders("{{first_name}} {{nickname}} {{nickname}}"), ["nickname"]);
  });

  test("a first name can't carry extra text into an email", () => {
    assert.equal(firstName("  Sara Khan "), "Sara");
    assert.equal(firstName("<b>Sara</b>"), "bSarab");
    assert.equal(firstName(""), "there");
  });
});

describe("interview form", () => {
  const base = {
    requestKey: "7f1c0f4e-6a59-4b8e-9f43-0c1a2b3c4d5e",
    title: "Screening call",
    type: "screening",
    round: "1",
    participantIds: ["2b7e1c3a-0d4f-4c59-8a61-9e0f1a2b3c4d"],
    day: "2027-01-14",
    time: "10:00",
    duration: "45",
    timeZone: "Europe/London",
    provider: "google_meet",
    meetingUrl: "https://meet.google.com/abc-defg-hij",
    send: "",
  };

  test("accepts a complete interview", () => {
    assert.equal(interviewSchema.safeParse(base).success, true);
  });

  test("needs an https link for an online interview and an address for an in-person one", () => {
    const http = interviewSchema.safeParse({ ...base, meetingUrl: "http://meet.example.com" });
    assert.equal(http.success, false);
    const inPerson = interviewSchema.safeParse({ ...base, provider: "in_person", meetingUrl: "" });
    assert.equal(inPerson.success, false);
    assert.equal(interviewSchema.safeParse({ ...base, provider: "in_person", meetingUrl: "", location: "12 King St" }).success, true);
  });

  test("won't send an invitation without its subject and message", () => {
    const parsed = interviewSchema.safeParse({ ...base, send: "on" });
    assert.equal(parsed.success, false);
    assert.equal(interviewSchema.safeParse({ ...base, send: "on", emailSubject: "Interview", emailBody: "Hi" }).success, true);
  });

  test("a reschedule needs a link too", () => {
    const moved = { day: "2027-01-15", time: "11:00", duration: "30", timeZone: "Europe/London", provider: "zoom", meetingUrl: "" };
    assert.equal(rescheduleSchema.safeParse(moved).success, false);
    assert.equal(rescheduleSchema.safeParse({ ...moved, meetingUrl: "https://zoom.us/j/123" }).success, true);
  });
});
