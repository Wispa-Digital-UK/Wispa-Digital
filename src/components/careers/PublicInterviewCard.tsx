import { CalendarClock, MapPin, Video } from "lucide-react";
import { notFound } from "next/navigation";
import { RateLimited } from "@/components/billing/RateLimited";
import { InterviewAnswer } from "@/components/careers/InterviewAnswer";
import { meetingProviders } from "@/config/hiring";
import { formatInZone, zoneLabel } from "@/lib/dates";
import { durationLabel, minutesBetween } from "@/lib/interviews";
import { clientIp, hashIp, takeToken } from "@/lib/rate-limit";
import { publicTokenSchema } from "@/lib/validations/billing";
import { getPublicInterview } from "@/services/interviews";
import type { PublicDocumentProps } from "@/types/billing";

/**
 * A candidate's interview as they see it from their email: when, where and how to join, and confirm or ask for
 * another time while it is still to come. Times are shown in the zone the interview was planned in, named.
 */
export async function PublicInterviewCard({ params }: PublicDocumentProps) {
  const { token } = await params;
  const parsed = publicTokenSchema.safeParse(token);
  if (!parsed.success) notFound();
  if (!takeToken(`interview-page:${hashIp(await clientIp())}`, 60, 60_000)) return <RateLimited />;
  const interview = await getPublicInterview(parsed.data);
  if (!interview) notFound();

  const zone = interview.timeZone;
  const inPerson = interview.provider === "in_person";
  const cancelled = interview.status === "cancelled";

  return (
    <article className="overflow-hidden rounded-3xl bg-white ring-1 ring-slate-200">
      <header className="border-b border-slate-200 bg-linear-to-br from-cyan-50 to-white px-6 py-6 sm:px-8">
        <p className="text-sm text-slate-600">{interview.company}</p>
        <h1 className="mt-1 font-display text-2xl font-semibold text-slate-950">
          {cancelled ? "This interview is cancelled" : `Hi ${interview.firstName}, here’s your interview`}
        </h1>
        <p className="mt-1 text-[15px] text-slate-600">
          {interview.title} · round {interview.round} · {interview.jobTitle}
        </p>
      </header>

      <dl className="grid gap-4 px-6 py-6 text-[15px] sm:px-8">
        <div className="flex gap-3">
          <dt className="sr-only">When</dt>
          <CalendarClock className="mt-0.5 size-5 shrink-0 text-cyan-700" aria-hidden="true" />
          <dd>
            <span className="block font-semibold text-slate-950">{formatInZone(interview.startsAt, "weekdayLongDate", zone)}</span>
            <span className="text-slate-700">
              {formatInZone(interview.startsAt, "time", zone)} to {formatInZone(interview.endsAt, "time", zone)} ({zoneLabel(interview.startsAt, zone)}) ·{" "}
              {durationLabel(minutesBetween(interview.startsAt, interview.endsAt))}
            </span>
          </dd>
        </div>
        <div className="flex gap-3">
          <dt className="sr-only">Where</dt>
          {inPerson ? <MapPin className="mt-0.5 size-5 shrink-0 text-cyan-700" aria-hidden="true" /> : <Video className="mt-0.5 size-5 shrink-0 text-cyan-700" aria-hidden="true" />}
          <dd className="min-w-0">
            <span className="block font-semibold text-slate-950">{meetingProviders[interview.provider].label}</span>
            {inPerson ? (
              <span className="whitespace-pre-line text-slate-700">{interview.location}</span>
            ) : !cancelled && interview.meetingUrl ? (
              <a href={interview.meetingUrl} target="_blank" rel="noopener noreferrer" className="break-all text-cyan-800 underline underline-offset-2">
                {interview.meetingUrl}
              </a>
            ) : null}
          </dd>
        </div>
      </dl>

      {interview.instructions && !cancelled ? (
        <section className="border-t border-slate-200 px-6 py-5 sm:px-8" aria-label="Notes from the team">
          <h2 className="mb-2 text-sm font-semibold text-slate-950">Notes from the team</h2>
          <p className="text-[15px] leading-7 whitespace-pre-line text-slate-700">{interview.instructions}</p>
        </section>
      ) : null}

      <section className="border-t border-slate-200 bg-slate-50 px-6 py-6 sm:px-8" aria-label="Your answer">
        {interview.answerable ? (
          <InterviewAnswer token={parsed.data} confirmation={interview.confirmation} />
        ) : (
          <p className="text-[15px] text-slate-700">
            {cancelled
              ? "The team will be in touch about what happens next."
              : "This interview can no longer be answered here. If anything has changed, just reply to the email we sent you."}
          </p>
        )}
      </section>
    </article>
  );
}
