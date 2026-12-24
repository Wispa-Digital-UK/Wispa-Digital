import assert from "node:assert/strict";
import { test } from "node:test";
import { googleCalendarLink, meetingIcs } from "@/lib/calendar";
import { bookingChangeLinks } from "@/lib/calcom";
import { fileKind } from "@/lib/file-kind";

const meeting = {
  id: "5929ec9f-e12e-4b52-9d38-fee8243a0b02",
  title: "QA-TEST kick-off; design, review",
  projectName: "QA-TEST shop",
  startsAt: new Date("2027-01-15T10:00:00Z"),
  endsAt: new Date("2027-01-15T10:30:00Z"),
  meetingUrl: "https://meet.google.com/abc-defg-hij",
};

test("a file's kind comes from its type when known, else its name", () => {
  assert.equal(fileKind("brief.pdf"), "pdf");
  assert.equal(fileKind("Logo FINAL.PNG"), "image");
  assert.equal(fileKind("walkthrough.mov"), "video");
  assert.equal(fileKind("numbers.xlsx"), "sheet");
  assert.equal(fileKind("deck.pptx"), "slides");
  assert.equal(fileKind("assets.zip"), "archive");
  assert.equal(fileKind("notes.txt"), "document");
  assert.equal(fileKind("no-extension"), "other");
  assert.equal(fileKind("scan", "image/jpeg"), "image", "the type wins over a missing extension");
  assert.equal(fileKind("contract.bin", "application/pdf; charset=binary"), "pdf");
});

test("Google Calendar opens with the meeting filled in, in UTC", () => {
  const url = new URL(googleCalendarLink(meeting));
  assert.equal(url.origin + url.pathname, "https://calendar.google.com/calendar/render");
  assert.equal(url.searchParams.get("action"), "TEMPLATE");
  assert.equal(url.searchParams.get("text"), meeting.title);
  assert.equal(url.searchParams.get("dates"), "20270115T100000Z/20270115T103000Z");
  assert.equal(url.searchParams.get("location"), meeting.meetingUrl);
  assert.match(url.searchParams.get("details") ?? "", /Project: QA-TEST shop/);
});

test("the .ics file escapes its text, keeps lines short and ends lines with CRLF", () => {
  const ics = meetingIcs({ ...meeting, title: `${meeting.title} ${"long ".repeat(20)}` }, "wispa.test", new Date("2026-12-23T12:00:00Z"));
  assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n"));
  assert.ok(ics.endsWith("END:VEVENT\r\nEND:VCALENDAR\r\n"));
  assert.match(ics, /UID:5929ec9f-e12e-4b52-9d38-fee8243a0b02@wispa\.test\r\n/);
  assert.match(ics, /DTSTART:20270115T100000Z\r\nDTEND:20270115T103000Z\r\n/);
  assert.match(ics, /SUMMARY:QA-TEST kick-off\\; design\\, review/, "semicolons and commas are escaped");
  assert.match(ics, /DESCRIPTION:Project: QA-TEST shop\\nJoin: https/, "line breaks become \\n");
  for (const line of ics.split("\r\n")) assert.ok(new TextEncoder().encode(line).length <= 75, `"${line}" is over 75 bytes`);
  assert.match(ics, /\r\n /, "a long line carries on after a space");
});

test("a Cal.com booking is moved or cancelled on Cal.com's own pages", () => {
  const config = { baseUrl: "https://cal.com", cloud: true, username: "wispa", eventSlug: "client-meeting", interviewSlug: "interview", webhookSecret: "x".repeat(16), api: null };
  assert.deepEqual(bookingChangeLinks(config, "abc 123"), { reschedule: "https://cal.com/reschedule/abc%20123", cancel: "https://cal.com/booking/abc%20123?cancel=true" });
});
