import { DEFAULT_TIME_ZONE } from "@/config/time";
import type { DateInput, DateStyle } from "@/types/common";

/*
 * Every date and time the app shows or sends goes through here, always in a named time zone: the server runs in UTC,
 * so a formatter without one prints UTC. Times are stored in UTC; screens show the viewer's zone (LocalTime), and
 * anything that leaves the screen (emails, notifications, the activity log, exports) uses DEFAULT_TIME_ZONE and says so.
 * Plain dates (YYYY-MM-DD, e.g. a due date) are calendar days and never move with a zone.
 */

const styles: Record<DateStyle, Intl.DateTimeFormatOptions> = {
  date: { day: "numeric", month: "short", year: "numeric" },
  shortDate: { day: "numeric", month: "short" },
  longDate: { day: "numeric", month: "long", year: "numeric" },
  numericDate: { day: "2-digit", month: "2-digit", year: "numeric" },
  dateTime: { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" },
  weekdayDateTime: { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" },
  weekdayLongDate: { weekday: "long", day: "numeric", month: "long", year: "numeric" },
  weekdayShortDate: { weekday: "short", day: "numeric", month: "short" },
  time: { hour: "2-digit", minute: "2-digit" },
};

/** Zones Intl names only by their offset ("GMT+5"), with the name people use for them. */
const zoneNames: Record<string, string> = { "Asia/Karachi": "PKT", "Asia/Kolkata": "IST", "Asia/Calcutta": "IST" };

const CALENDAR_DAY = /^\d{4}-\d{2}-\d{2}$/;
const OFFSET_NAME = /^(GMT|UTC)[+-]/;

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatter(style: DateStyle | "zone", zone: string, locale = "en-GB"): Intl.DateTimeFormat {
  const key = `${locale}|${style}|${zone}`;
  let found = formatters.get(key);
  if (!found) {
    found = new Intl.DateTimeFormat(locale, style === "zone" ? { timeZone: zone, timeZoneName: "short" } : { ...styles[style], timeZone: zone });
    formatters.set(key, found);
  }
  return found;
}

/** True for a zone Intl knows, such as "Asia/Karachi". */
export function isTimeZone(zone: unknown): zone is string {
  if (typeof zone !== "string" || zone.length === 0 || zone.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

/** The zone the browser is in, or the agency's when it can't say. */
export function browserTimeZone(): string {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return isTimeZone(zone) ? zone : DEFAULT_TIME_ZONE;
}

/** A plain date is midnight UTC on that day, so it formats as the same day anywhere; null when it isn't a date. */
function toDate(value: DateInput): { date: Date; calendar: boolean } | null {
  const calendar = typeof value === "string" && CALENDAR_DAY.test(value);
  const date = calendar ? new Date(`${value}T00:00:00Z`) : new Date(value);
  return Number.isNaN(date.getTime()) ? null : { date, calendar };
}

/** "30 Dec 2026, 12:00" in `zone` (by default the agency's); a dash when there is no date. */
export function formatInZone(value: DateInput | null | undefined, style: DateStyle = "dateTime", zone: string = DEFAULT_TIME_ZONE): string {
  const parsed = value ? toDate(value) : null;
  if (!parsed) return "—";
  return formatter(style, parsed.calendar ? "UTC" : zone).format(parsed.date);
}

/** The zone's short name at that moment: "PKT", "GMT" or "BST" (it changes with daylight saving), "EST"; else "GMT+10". */
export function zoneLabel(value: DateInput, zone: string = DEFAULT_TIME_ZONE): string {
  if (zoneNames[zone]) return zoneNames[zone];
  const date = new Date(value);
  const name = (locale: string) => formatter("zone", zone, locale).formatToParts(date).find((part) => part.type === "timeZoneName")?.value ?? zone;
  const british = name("en-GB");
  if (!OFFSET_NAME.test(british)) return british;
  const american = name("en-US");
  return OFFSET_NAME.test(american) ? british : american;
}

/** "30 Dec 2026, 12:00 (PKT)": meeting times, and every time that leaves the screen, say which zone they're in. */
export function formatWithZone(value: DateInput | null | undefined, style: DateStyle = "dateTime", zone: string = DEFAULT_TIME_ZONE): string {
  const text = formatInZone(value, style, zone);
  return text === "—" || !value ? text : `${text} (${zoneLabel(value, zone)})`;
}

/** "30 Dec 2026": a day (a plain date as it is, a time as its day in `zone`). */
export function formatDate(value: DateInput | null | undefined, zone?: string): string {
  return formatInZone(value, "date", zone);
}

/** "30 Dec 2026, 12:00" in `zone`, without its name: for screens, where LocalTime picks the zone. */
export function formatDateTime(value: DateInput | null | undefined, zone?: string): string {
  return formatInZone(value, "dateTime", zone);
}

/** "11 December 2026": for article dates written out in full. */
export function formatLongDate(value: DateInput | null | undefined, zone?: string): string {
  return formatInZone(value, "longDate", zone);
}

/** "09/12/2026": the UK's numeric date. */
export function formatNumericDate(value: DateInput | null | undefined, zone?: string): string {
  return formatInZone(value, "numericDate", zone);
}

/** "9 Dec": for cards and rows where the year is obvious. */
export function formatShortDate(value: DateInput | null | undefined, zone?: string): string {
  return formatInZone(value, "shortDate", zone);
}

/** A month's (yyyy-mm) first and last days. */
export function monthDays(month: string): { from: string; to: string } {
  const last = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate();
  return { from: `${month}-01`, to: `${month}-${String(last).padStart(2, "0")}` };
}

/** The last `count` months up to a day's own, newest first, as yyyy-mm. */
export function recentMonths(today: string, count: number): string[] {
  const [year, month] = [Number(today.slice(0, 4)), Number(today.slice(5, 7))];
  return Array.from({ length: count }, (_, back) => new Date(Date.UTC(year, month - 1 - back, 1)).toISOString().slice(0, 7));
}

const isoDays = new Map<string, Intl.DateTimeFormat>();

/** Today's calendar day (yyyy-mm-dd) in `zone`, e.g. to compare with a deadline. */
export function todayIn(zone: string = DEFAULT_TIME_ZONE, now: Date = new Date()): string {
  let isoDay = isoDays.get(zone);
  if (!isoDay) {
    isoDay = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" });
    isoDays.set(zone, isoDay);
  }
  return isoDay.format(now);
}

const wallClocks = new Map<string, Intl.DateTimeFormat>();

/** The wall-clock time `date` shows in `zone`, read back as if it were UTC (ms). */
function wallClock(date: Date, zone: string): number {
  let clock = wallClocks.get(zone);
  if (!clock) {
    clock = new Intl.DateTimeFormat("en-GB", {
      timeZone: zone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    wallClocks.set(zone, clock);
  }
  const part = Object.fromEntries(clock.formatToParts(date).map((piece) => [piece.type, Number(piece.value)]));
  return Date.UTC(part.year!, part.month! - 1, part.day!, part.hour!, part.minute!, part.second!);
}

/**
 * The moment a day and time (yyyy-mm-dd, HH:MM) on the clocks of `zone` happens, e.g. 10:00 in London on 14 July is
 * 09:00 UTC. A time skipped by a clock change lands just after it. Null for anything that isn't a real day, time and zone.
 */
export function zonedTimeToUtc(day: string, time: string, zone: string): Date | null {
  if (!CALENDAR_DAY.test(day) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) || !isTimeZone(zone)) return null;
  const target = Date.parse(`${day}T${time}:00Z`);
  // Date.parse rolls 30 February over into March, so the day has to come back unchanged.
  if (Number.isNaN(target) || new Date(target).toISOString().slice(0, 10) !== day) return null;
  let utc = target;
  // Twice, so a guess that crossed a clock change settles on the right side of it.
  for (let pass = 0; pass < 2; pass += 1) utc += target - wallClock(new Date(utc), zone);
  return new Date(utc);
}

/** The day (yyyy-mm-dd) and time (HH:MM) a moment shows on the clocks of `zone`: the reverse of zonedTimeToUtc. */
export function zonedParts(value: DateInput, zone: string = DEFAULT_TIME_ZONE): { day: string; time: string } {
  const iso = new Date(wallClock(new Date(value), zone)).toISOString();
  return { day: iso.slice(0, 10), time: iso.slice(11, 16) };
}

/** True when two times fall on the same calendar day in `zone`. */
export function sameDay(a: DateInput, b: DateInput, zone: string = DEFAULT_TIME_ZONE): boolean {
  return formatInZone(a, "date", zone) === formatInZone(b, "date", zone);
}

/** "Today", "Yesterday" or "21 December 2026" in `zone`: the day above a run of messages. */
export function dayLabel(value: DateInput, now: Date = new Date(), zone: string = DEFAULT_TIME_ZONE): string {
  if (sameDay(value, now, zone)) return "Today";
  if (sameDay(value, new Date(now.getTime() - 86_400_000), zone)) return "Yesterday";
  return formatInZone(value, "longDate", zone);
}

const relativeFormatter = new Intl.RelativeTimeFormat("en-GB", { numeric: "auto" });

/** "just now", "5 minutes ago", "yesterday"; past a week, the date and time in `zone`. */
export function timeAgo(value: DateInput, now = Date.now(), zone: string = DEFAULT_TIME_ZONE): string {
  const seconds = Math.round((new Date(value).getTime() - now) / 1000);
  if (seconds > -45) return "just now";
  if (seconds > -3600) return relativeFormatter.format(Math.round(seconds / 60), "minute");
  if (seconds > -86_400) return relativeFormatter.format(Math.round(seconds / 3600), "hour");
  if (seconds > -604_800) return relativeFormatter.format(Math.round(seconds / 86_400), "day");
  return formatInZone(value, "dateTime", zone);
}
