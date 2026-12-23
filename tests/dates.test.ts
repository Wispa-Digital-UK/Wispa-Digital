import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { DEFAULT_TIME_ZONE } from "@/config/time";
import { dayLabel, formatDate, formatInZone, formatWithZone, isTimeZone, sameDay, timeAgo, zoneLabel } from "@/lib/dates";

const KARACHI = "Asia/Karachi";
const LONDON = "Europe/London";

describe("formatInZone", () => {
  test("shows a stored UTC time in the zone asked for, never the machine's", () => {
    const noonInKarachi = "2026-12-30T07:00:00Z";
    assert.equal(formatInZone(noonInKarachi, "dateTime", KARACHI), "30 Dec 2026, 12:00");
    assert.equal(formatInZone(noonInKarachi, "dateTime", LONDON), "30 Dec 2026, 07:00");
    assert.equal(formatInZone(new Date(noonInKarachi), "time", KARACHI), "12:00");
  });

  test("meeting times name their zone", () => {
    assert.equal(formatWithZone("2026-12-30T07:00:00Z", "dateTime", KARACHI), "30 Dec 2026, 12:00 (PKT)");
    assert.equal(formatWithZone("2026-12-30T07:00:00Z", "weekdayDateTime", KARACHI), "Wed, 30 Dec 2026, 12:00 (PKT)");
    assert.equal(formatWithZone("2026-12-30T07:00:00Z", "dateTime", LONDON), "30 Dec 2026, 07:00 (GMT)");
  });

  test("a time that crosses midnight lands on the right day in each zone", () => {
    const lateInLondon = "2026-12-30T20:30:00Z";
    assert.equal(formatWithZone(lateInLondon, "dateTime", KARACHI), "31 Dec 2026, 01:30 (PKT)");
    assert.equal(formatWithZone(lateInLondon, "dateTime", LONDON), "30 Dec 2026, 20:30 (GMT)");
    assert.equal(formatDate(lateInLondon, KARACHI), "31 Dec 2026");
    assert.equal(formatDate(lateInLondon, LONDON), "30 Dec 2026");
  });

  test("London's clocks going forward (28 Mar 2027) and back (25 Oct 2026)", () => {
    assert.equal(formatWithZone("2027-03-28T00:30:00Z", "dateTime", LONDON), "28 Mar 2027, 00:30 (GMT)");
    assert.equal(formatWithZone("2027-03-28T01:30:00Z", "dateTime", LONDON), "28 Mar 2027, 02:30 (BST)");
    // The same wall-clock time twice in one night: only the zone's name tells them apart.
    assert.equal(formatWithZone("2026-10-25T00:30:00Z", "dateTime", LONDON), "25 Oct 2026, 01:30 (BST)");
    assert.equal(formatWithZone("2026-10-25T01:30:00Z", "dateTime", LONDON), "25 Oct 2026, 01:30 (GMT)");
    // Karachi has no daylight saving: five hours ahead of UTC all year.
    assert.equal(formatWithZone("2027-07-01T07:00:00Z", "dateTime", KARACHI), "1 Jul 2027, 12:00 (PKT)");
    assert.equal(formatWithZone("2027-07-01T07:00:00Z", "dateTime", LONDON), "1 Jul 2027, 08:00 (BST)");
  });

  test("a plain date is a calendar day and never moves with a zone", () => {
    for (const zone of [KARACHI, LONDON, "Pacific/Honolulu", "Pacific/Kiritimati"]) {
      assert.equal(formatDate("2026-12-30", zone), "30 Dec 2026");
    }
    assert.equal(formatInZone("2026-12-30", "shortDate", "Pacific/Honolulu"), "30 Dec");
  });

  test("uses the agency's zone when none is given", () => {
    assert.equal(formatInZone("2026-12-30T07:00:00Z"), formatInZone("2026-12-30T07:00:00Z", "dateTime", DEFAULT_TIME_ZONE));
    assert.equal(formatWithZone("2026-12-30T07:00:00Z"), `${formatInZone("2026-12-30T07:00:00Z")} (${zoneLabel("2026-12-30T07:00:00Z", DEFAULT_TIME_ZONE)})`);
  });

  test("no date, or a bad one, is a dash", () => {
    assert.equal(formatInZone(null), "—");
    assert.equal(formatInZone(undefined), "—");
    assert.equal(formatInZone("not a date"), "—");
    assert.equal(formatWithZone(null), "—");
  });
});

describe("zoneLabel", () => {
  test("names zones the way people say them", () => {
    assert.equal(zoneLabel("2026-12-30T07:00:00Z", KARACHI), "PKT");
    assert.equal(zoneLabel("2026-12-30T07:00:00Z", LONDON), "GMT");
    assert.equal(zoneLabel("2026-07-01T07:00:00Z", LONDON), "BST");
    assert.equal(zoneLabel("2026-07-01T07:00:00Z", "America/New_York"), "EDT");
    assert.equal(zoneLabel("2026-12-30T07:00:00Z", "Asia/Dubai"), "GST");
    assert.equal(zoneLabel("2026-12-30T07:00:00Z", "UTC"), "UTC");
  });
});

describe("timeAgo", () => {
  const now = Date.parse("2026-12-30T12:00:00Z");
  test("counts back from now", () => {
    assert.equal(timeAgo("2026-12-30T11:59:30Z", now), "just now");
    assert.equal(timeAgo("2026-12-30T11:55:00Z", now), "5 minutes ago");
    assert.equal(timeAgo("2026-12-30T09:00:00Z", now), "3 hours ago");
    assert.equal(timeAgo("2026-12-29T12:00:00Z", now), "yesterday");
  });

  test("past a week it is the date and time in the viewer's zone", () => {
    assert.equal(timeAgo("2026-12-01T20:30:00Z", now, KARACHI), "2 Dec 2026, 01:30");
    assert.equal(timeAgo("2026-12-01T20:30:00Z", now, LONDON), "1 Dec 2026, 20:30");
  });
});

describe("isTimeZone", () => {
  test("accepts real zones only", () => {
    assert.equal(isTimeZone(KARACHI), true);
    assert.equal(isTimeZone("Mars/Olympus"), false);
    assert.equal(isTimeZone(""), false);
    assert.equal(isTimeZone(42), false);
  });
});

describe("message days", () => {
  const now = new Date("2026-12-23T22:30:00Z");

  test("two times share a day in one zone and not in another", () => {
    // 23:30 in London is 04:30 the next morning in Karachi.
    assert.equal(sameDay("2026-12-23T09:00:00Z", "2026-12-23T23:30:00Z", LONDON), true);
    assert.equal(sameDay("2026-12-23T09:00:00Z", "2026-12-23T23:30:00Z", KARACHI), false);
  });

  test("says Today and Yesterday in the viewer's zone, else the date in full", () => {
    assert.equal(dayLabel("2026-12-23T08:00:00Z", now, LONDON), "Today");
    assert.equal(dayLabel("2026-12-22T08:00:00Z", now, LONDON), "Yesterday");
    assert.equal(dayLabel("2026-12-20T08:00:00Z", now, LONDON), "20 December 2026");
    // Already the 24th in Karachi, so the morning of the 23rd there was yesterday.
    assert.equal(dayLabel("2026-12-23T08:00:00Z", now, KARACHI), "Yesterday");
  });
});
