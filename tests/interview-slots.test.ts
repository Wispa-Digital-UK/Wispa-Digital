import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { shareSlots, withBookings, workdaySlots } from "@/lib/interview-slots";
import type { BookedTime, FreeSlot } from "@/types/hiring";

const DAY = "2099-01-15";
const at = (time: string, minutes = 30): FreeSlot => ({ time, minutes });
const booking = (from: string, to: string, extra: Partial<BookedTime> = {}): BookedTime => ({
  startsAt: new Date(`${DAY}T${from}:00Z`),
  endsAt: new Date(`${DAY}T${to}:00Z`),
  label: "Sudais Khan",
  busy: false,
  ...extra,
});

describe("workdaySlots", () => {
  test("fills the working hours back to back, and never runs past the end", () => {
    assert.deepEqual(
      workdaySlots(DAY, "Europe/London", 45, { from: "09:00", to: "11:00" }).map((slot) => slot.time),
      ["09:00", "09:45"],
    );
  });

  test("leaves out times already past", () => {
    const now = new Date(`${DAY}T09:40:00Z`);
    assert.deepEqual(
      workdaySlots(DAY, "Europe/London", 30, { from: "09:00", to: "11:00" }, now).map((slot) => slot.time),
      ["10:00", "10:30"],
    );
  });
});

describe("withBookings", () => {
  test("a booked time Cal.com leaves out comes back as taken, in its place", () => {
    assert.deepEqual(withBookings([at("09:00"), at("10:00")], [booking("09:30", "10:00")], DAY, "Europe/London", 30), [
      { time: "09:00", minutes: 30, taken: null },
      { time: "09:30", minutes: 30, taken: "Sudais Khan" },
      { time: "10:00", minutes: 30, taken: null },
    ]);
  });

  test("an interviewer's other interview takes every time it overlaps", () => {
    const slots = withBookings([at("09:00"), at("09:30"), at("10:00")], [booking("09:15", "09:45", { busy: true })], DAY, "Europe/London", 30);
    assert.deepEqual(
      slots.map((slot) => slot.taken),
      ["Sudais Khan", "Sudais Khan", null],
    );
  });

  test("a time Cal.com still calls free stays free when no interviewer is busy", () => {
    assert.equal(withBookings([at("09:30")], [booking("09:30", "10:00")], DAY, "Europe/London", 30)[0]!.taken, null);
  });

  test("bookings are read on the zone's clocks, and other days' are left out", () => {
    assert.deepEqual(withBookings([], [booking("09:30", "10:00")], DAY, "Asia/Karachi", 30), [{ time: "14:30", minutes: 30, taken: "Sudais Khan" }]);
    assert.deepEqual(withBookings([], [booking("20:00", "20:30")], DAY, "Asia/Karachi", 30), []);
  });
});

describe("shareSlots", () => {
  const slots = [at("09:00"), at("09:30"), at("10:00")].map((slot) => ({ ...slot, taken: slot.time === "09:30" ? "Sudais Khan" : null }));

  test("gives everyone the next free time, skipping booked ones, and says who is left over", () => {
    assert.deepEqual(shareSlots(["a", "b", "c"], {}, slots, 30), { a: "09:00", b: "10:00", c: null });
  });

  test("HR's pick stands and the others go round it; a pick that is booked is replaced", () => {
    assert.deepEqual(shareSlots(["a", "b"], { b: "09:00" }, slots, 30), { a: "10:00", b: "09:00" });
    assert.deepEqual(shareSlots(["a"], { a: "09:30" }, slots, 30), { a: "09:00" });
  });

  test("times that overlap are never both given", () => {
    const close = [at("09:00"), at("09:15"), at("09:30")].map((slot) => ({ ...slot, taken: null }));
    assert.deepEqual(shareSlots(["a", "b"], {}, close, 30), { a: "09:00", b: "09:30" });
  });
});
