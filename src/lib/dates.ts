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
