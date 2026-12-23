import type { CalendarMeeting } from "@/types/portal";

/*
 * A meeting for the client's own calendar: a Google Calendar link, or an .ics file that Apple Calendar, Outlook and
 * the rest open. Times go in UTC, so every calendar shows them in its own zone.
 */

/** 20261230T120000Z */
const stamp = (value: Date | string) => new Date(value).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** Text as an .ics value: backslashes, commas, semicolons and line breaks escaped. */
const icsText = (value: string) => value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** Lines of an .ics file are at most 75 bytes; a longer one carries on in lines that start with a space. */
function fold(line: string): string {
  const encoder = new TextEncoder();
  const lines: string[] = [];
  let current = "";
  for (const char of line) {
    if (encoder.encode(current + char).length > (lines.length ? 74 : 75)) {
      lines.push(current);
      current = char;
    } else {
      current += char;
    }
  }
  lines.push(current);
  return lines.join("\r\n ");
}

/** What the event says about itself: the project, and where to join. */
const details = (meeting: CalendarMeeting) => [`Project: ${meeting.projectName}`, meeting.meetingUrl ? `Join: ${meeting.meetingUrl}` : null].filter(Boolean).join("\n");

/** A link that opens Google Calendar with the meeting filled in, ready to save. */
export function googleCalendarLink(meeting: CalendarMeeting): string {
  const url = new URL("https://calendar.google.com/calendar/render");
  url.searchParams.set("action", "TEMPLATE");
  url.searchParams.set("text", meeting.title);
  url.searchParams.set("dates", `${stamp(meeting.startsAt)}/${stamp(meeting.endsAt)}`);
  url.searchParams.set("details", details(meeting));
  if (meeting.meetingUrl) url.searchParams.set("location", meeting.meetingUrl);
  return url.toString();
}

/** The meeting as an .ics file. `host` makes its UID unique, so adding it twice updates it rather than doubling it. */
export function meetingIcs(meeting: CalendarMeeting, host: string, now = new Date()): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Wispa Digital//Client portal//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${meeting.id}@${host}`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(meeting.startsAt)}`,
    `DTEND:${stamp(meeting.endsAt)}`,
    `SUMMARY:${icsText(meeting.title)}`,
    `DESCRIPTION:${icsText(details(meeting))}`,
    ...(meeting.meetingUrl ? [`LOCATION:${icsText(meeting.meetingUrl)}`, `URL:${meeting.meetingUrl}`] : []),
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return `${lines.map(fold).join("\r\n")}\r\n`;
}
