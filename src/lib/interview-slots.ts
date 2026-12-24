import { zonedParts, zonedTimeToUtc } from "@/lib/dates";
import { interviewWindow, minutesBetween } from "@/lib/interviews";
import type { BookedTime, FreeSlot, InterviewSlot } from "@/types/hiring";

const clockMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

const clockTime = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/** Back-to-back times of one length between two hours of a day, leaving out those already past. */
export function workdaySlots(day: string, timeZone: string, minutes: number, hours: { from: string; to: string }, now: Date = new Date()): FreeSlot[] {
  const slots: FreeSlot[] = [];
  for (let at = clockMinutes(hours.from); at + minutes <= clockMinutes(hours.to); at += minutes) {
    const time = clockTime(at);
    const startsAt = zonedTimeToUtc(day, time, timeZone);
    if (startsAt && startsAt > now) slots.push({ time, minutes });
  }
  return slots;
}

/**
 * A day's times with the booked ones marked, so a picker can show them disabled. A free time marks as taken only when
 * one of the interviewers is busy then; a booking on a time that isn't offered (Cal.com leaves out what it has booked)
 * is added as a taken time of its own.
 */
export function withBookings(free: FreeSlot[], bookings: BookedTime[], day: string, timeZone: string, fallbackMinutes: number): InterviewSlot[] {
  const slots: InterviewSlot[] = free.map((slot) => ({ ...slot, taken: null }));
  for (const booking of bookings) {
    const during = slots.filter((slot) => {
      const window = interviewWindow(day, slot.time, slot.minutes ?? fallbackMinutes, timeZone);
      return window !== null && window.startsAt < booking.endsAt && window.endsAt > booking.startsAt;
    });
    if (booking.busy) for (const slot of during) slot.taken ??= booking.label;
    const at = zonedParts(booking.startsAt, timeZone);
    if (!during.length && at.day === day) slots.push({ time: at.time, minutes: minutesBetween(booking.startsAt, booking.endsAt), taken: booking.label });
  }
  return slots.sort((a, b) => a.time.localeCompare(b.time));
}

/** Whether two times of one day overlap. */
export function slotsOverlap(a: FreeSlot, b: FreeSlot, fallbackMinutes: number): boolean {
  const [startA, startB] = [clockMinutes(a.time), clockMinutes(b.time)];
  return startA < startB + (b.minutes ?? fallbackMinutes) && startB < startA + (a.minutes ?? fallbackMinutes);
}

/**
 * One time each for several candidates, none overlapping: what HR picked stands while it is still free, and everyone
 * else gets the earliest time left. Null for those the day has no room for.
 */
export function shareSlots(ids: string[], picks: Record<string, string>, slots: InterviewSlot[], fallbackMinutes: number): Record<string, string | null> {
  const free = slots.filter((slot) => !slot.taken);
  const given: InterviewSlot[] = [];
  const shared: Record<string, string | null> = {};
  const give = (id: string, slot: InterviewSlot | undefined) => {
    if (slot) given.push(slot);
    shared[id] = slot?.time ?? null;
  };
  const open = (slot: InterviewSlot) => !given.some((other) => slotsOverlap(slot, other, fallbackMinutes));
  for (const id of ids) {
    const picked = free.find((slot) => slot.time === picks[id]);
    if (picked && open(picked)) give(id, picked);
  }
  for (const id of ids) if (!(id in shared)) give(id, free.find(open));
  return shared;
}
