import { siteUrl } from "@/config/site";
import { formatInZone, zonedTimeToUtc, zoneLabel } from "@/lib/dates";
import type { InterviewForEmail, InterviewMode, InterviewPhase, InterviewStep, TemplateValues } from "@/types/hiring";
import type { Interview, MeetingProvider } from "@/types/models/hiring";

/** When an interview starts and ends, from the day and time on its zone's clocks. Null when the day or time is not real. */
export function interviewWindow(day: string, time: string, minutes: number, zone: string): { startsAt: Date; endsAt: Date } | null {
  const startsAt = zonedTimeToUtc(day, time, zone);
  return startsAt ? { startsAt, endsAt: new Date(startsAt.getTime() + minutes * 60_000) } : null;
}

/** "45 minutes", "1 hour", "1 hour 30 minutes". */
export function durationLabel(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const parts = [hours ? `${hours} hour${hours === 1 ? "" : "s"}` : "", rest ? `${rest} minute${rest === 1 ? "" : "s"}` : ""];
  return parts.filter(Boolean).join(" ") || "0 minutes";
}

/** "Ana", "Ana and Sam", "Ana, Sam and Lee". */
export function namesList(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

/** Whole minutes between two times. */
export const minutesBetween = (start: Date, end: Date) => Math.round((end.getTime() - start.getTime()) / 60_000);

/**
 * The interview's placeholders, shown in the zone it was planned in. The wizard uses this for its preview and the
 * server for every email, so the candidate reads what HR saw.
 */
export function interviewTemplateValues(interview: InterviewForEmail, interviewers: readonly string[]): TemplateValues {
  const zone = interview.timeZone;
  return {
    interview_title: interview.title,
    round: String(interview.round),
    interview_date: formatInZone(interview.startsAt, "weekdayLongDate", zone),
    interview_time: `${formatInZone(interview.startsAt, "time", zone)} to ${formatInZone(interview.endsAt, "time", zone)}`,
    time_zone: zoneLabel(interview.startsAt, zone),
    duration: durationLabel(minutesBetween(interview.startsAt, interview.endsAt)),
    interviewers: namesList(interviewers),
    meeting_link: placeText(interview),
    instructions: interview.instructions,
  };
}

/** Whether an interview is a video call, which has a link to join. */
export const isVideo = (provider: MeetingProvider): boolean => provider !== "in_person" && provider !== "phone";

/** Video, by phone or on-site. */
export const modeOf = (provider: MeetingProvider): InterviewMode => (provider === "phone" ? "phone" : provider === "in_person" ? "on_site" : "video");

/** Where to be: the link, the address, or that we call them. */
export const placeText = ({ provider, location, meetingUrl }: Pick<InterviewForEmail, "provider" | "location" | "meetingUrl">): string | null =>
  provider === "phone" ? `By phone. We’ll call you${location ? ` on ${location}` : ""}.` : provider === "in_person" ? location : meetingUrl;

/** The candidate's page for confirming an interview or asking for another time. */
export const interviewResponseLink = (token: string) => new URL(`/interview/${token}`, siteUrl).toString();

/** A calendar day (yyyy-mm-dd) moved by whole days. */
export function addDays(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** The Monday of a day's week. */
export function weekStart(day: string): string {
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
  return addDays(day, weekday === 0 ? -6 : 1 - weekday);
}

/**
 * Where an interview is by the clock. This is the one rule for "coming up": planned and not over yet. Times are
 * moments, so the zone they are shown in makes no difference.
 */
export function interviewPhase({ status, startsAt, endsAt }: Pick<Interview, "status" | "startsAt" | "endsAt">, now: Date): InterviewPhase {
  if (status === "cancelled" || status === "completed" || status === "no_show") return status;
  if (endsAt.getTime() < now.getTime()) return "finished";
  return startsAt.getTime() <= now.getTime() ? "running" : "upcoming";
}

export const isComingUp = (interview: Pick<Interview, "status" | "startsAt" | "endsAt">, now: Date): boolean => ["upcoming", "running"].includes(interviewPhase(interview, now));

/** The same rule for SQL, on `i` (interviews). */
export const COMING_UP_SQL = "i.status in ('scheduled', 'rescheduled') and i.ends_at >= now()";

/** The interview held last, unless one is still coming up. One they missed wasn’t held. */
export function lastHeld<T extends Pick<Interview, "status" | "startsAt" | "endsAt">>(interviews: readonly T[], now: Date): T | null {
  if (interviews.some((interview) => isComingUp(interview, now))) return null;
  return interviews.filter((interview) => interview.status !== "cancelled" && interview.status !== "no_show").reduce<T | null>((last, interview) => (last && last.startsAt >= interview.startsAt ? last : interview), null);
}

/** What someone's interviews need next. One marked as done with nobody on it can't get feedback, so it isn't waited for. */
export function interviewStep(interviews: readonly Pick<Interview, "status" | "startsAt" | "endsAt" | "feedbackCount" | "participants">[], now: Date): InterviewStep {
  if (interviews.some((interview) => isComingUp(interview, now))) return "booked";
  const last = lastHeld(interviews, now);
  if (!last) return "book";
  return last.feedbackCount === 0 && (last.status !== "completed" || last.participants.length > 0) ? "feedback" : "decide";
}

/** True once an interview's start time has come. */
export const hasStarted = (startsAt: Date, now: Date = new Date()) => startsAt.getTime() <= now.getTime();
