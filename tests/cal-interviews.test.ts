import assert from "node:assert/strict";
import { afterEach, before, beforeEach, describe, test } from "node:test";

/** Cal.com's API, played by a list of answers; every call is kept so a test can read what was sent. */
interface Call {
  method: string;
  url: URL;
  version: string | null;
  body: Record<string, unknown> | null;
}
type Answer = (call: Call) => { status?: number; body: unknown } | null;

const calls: Call[] = [];
let answers: Answer[] = [];
const realFetch = globalThis.fetch;

const DAY = "2099-01-15";
const slots: Answer = (call) => (call.url.pathname === "/v2/slots" ? { body: { status: "success", data: { [DAY]: [{ start: `${DAY}T10:00:00.000Z`, end: `${DAY}T10:30:00.000Z` }] } } } : null);
const booking = (extra: object = {}) => ({ uid: "new-uid", title: "Interview", start: `${DAY}T10:00:00Z`, end: `${DAY}T10:30:00Z`, status: "accepted", metadata: {}, attendees: [], ...extra });
const time = { day: DAY, time: "10:00", timeZone: "Europe/London", duration: 30, startsAt: new Date(`${DAY}T10:00:00Z`) };
const candidate = { name: "Sara Khan", email: "sara@example.com" };

let cal: typeof import("@/services/cal-interviews");

before(async () => {
  Object.assign(process.env, {
    DATABASE_URL: process.env.DATABASE_URL ?? "postgres://user:pass@localhost:5432/none",
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET ?? "x".repeat(40),
    BETTER_AUTH_URL: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
    SUPABASE_URL: process.env.SUPABASE_URL ?? "http://localhost:54321",
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "test",
    CALCOM_BASE_URL: "https://cal.com",
    CALCOM_USERNAME: "wispa",
    CALCOM_WEBHOOK_SECRET: "a-secret-of-enough-length",
    CALCOM_API_KEY: "cal_test",
    CALCOM_INTERVIEW_EVENT_SLUG: "interview",
  });
  cal = await import("@/services/cal-interviews");
});

beforeEach(() => {
  calls.length = 0;
  answers = [slots];
  globalThis.fetch = async (input, init) => {
    const headers = new Headers(init?.headers);
    const call: Call = { method: init?.method ?? "GET", url: new URL(String(input)), version: headers.get("cal-api-version"), body: init?.body ? JSON.parse(String(init.body)) : null };
    calls.push(call);
    for (const answer of answers) {
      const found = answer(call);
      if (found) return new Response(JSON.stringify(found.body), { status: found.status ?? 200 });
    }
    throw new Error(`Unexpected call: ${call.method} ${call.url}`);
  };
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

const posts = (path: string) => calls.filter((call) => call.method === "POST" && call.url.pathname === path);

describe("interviews on Cal.com", () => {
  test("free times are asked for the whole day of the zone, and read on its clocks", async () => {
    assert.deepEqual(await cal.listCalInterviewTimes(DAY, "Asia/Karachi"), [{ time: "15:00", minutes: 30 }]);
    const { searchParams } = calls[0]!.url;
    assert.equal(searchParams.get("eventTypeSlug"), "interview");
    assert.equal(searchParams.get("start"), "2099-01-14T19:00:00.000Z");
    assert.equal(searchParams.get("end"), "2099-01-15T19:00:00.000Z");
    assert.equal(calls[0]!.version, "2024-09-04");
  });

  test("booking sends the candidate and returns the link Cal.com made", async () => {
    answers.push((call) => (call.method === "POST" ? { status: 201, body: { status: "success", data: booking({ location: "https://meet.google.com/abc-defg-hij" }) } } : null));
    const made = await cal.bookCalInterview(time, candidate);
    assert.deepEqual(made, { uid: "new-uid", meetingUrl: "https://meet.google.com/abc-defg-hij", endsAt: new Date(`${DAY}T10:30:00Z`) });
    const [sent] = posts("/v2/bookings");
    assert.deepEqual(sent!.body, {
      start: `${DAY}T10:00:00.000Z`,
      eventTypeSlug: "interview",
      username: "wispa",
      attendee: { ...candidate, timeZone: "Europe/London", language: "en" },
      metadata: { source: "interview" },
    });
  });

  test("a link that isn't ready is read again, then falls back to the booking's page", async () => {
    answers.push((call) => (call.method === "POST" ? { status: 201, body: { data: booking({ location: "integrations:google:meet" }) } } : null));
    const late: Answer = (call) => (call.url.pathname === "/v2/bookings/new-uid" ? { body: { data: booking({ location: "https://meet.google.com/late" }) } } : null);
    answers.push(late);
    assert.equal((await cal.bookCalInterview(time, candidate)).meetingUrl, "https://meet.google.com/late");
    answers = answers.filter((answer) => answer !== late);
    answers.push((call) => (call.url.pathname === "/v2/bookings/new-uid" ? { body: { data: booking() } } : null));
    assert.equal((await cal.bookCalInterview(time, candidate)).meetingUrl, "https://cal.com/booking/new-uid");
  });

  test("a time that isn't free, or another length, books nothing", async () => {
    await assert.rejects(cal.bookCalInterview({ ...time, time: "11:00", startsAt: new Date(`${DAY}T11:00:00Z`) }, candidate), /isn’t free/);
    await assert.rejects(cal.bookCalInterview({ ...time, duration: 45 }, candidate), /last 30 minutes/);
    assert.equal(posts("/v2/bookings").length, 0);
  });

  test("Cal.com's reason for refusing reaches HR", async () => {
    answers.push((call) => (call.method === "POST" ? { status: 400, body: { status: "error", error: { message: "Too soon to book" } } } : null));
    await assert.rejects(cal.bookCalInterview(time, candidate), /couldn’t book that time: Too soon to book/);
  });

  test("moving counts the booking's own time as free and follows its new uid", async () => {
    answers.push((call) => (call.method === "POST" ? { status: 201, body: { data: booking({ uid: "moved-uid", location: "https://meet.google.com/x" }) } } : null));
    assert.equal((await cal.moveCalInterview("old-uid", time)).uid, "moved-uid");
    assert.equal(calls[0]!.url.searchParams.get("bookingUidToReschedule"), "old-uid");
    assert.equal(posts("/v2/bookings/old-uid/reschedule")[0]!.body!.start, `${DAY}T10:00:00.000Z`);
  });

  test("cancelling one already cancelled counts as done; another refusal doesn't", async () => {
    let message = "Booking has already been cancelled";
    answers.push((call) => (call.method === "POST" ? { status: 400, body: { error: { message } } } : null));
    await cal.cancelCalInterview("old-uid");
    message = "Not allowed";
    await assert.rejects(cal.cancelCalInterview("old-uid"), /couldn’t cancel the booking: Not allowed/);
  });
});
