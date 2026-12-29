"use client";

import { ArrowLeft, ArrowRight, CalendarCheck, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useEffectEvent, useMemo, useState } from "react";
import { checkConflictsAction, scheduleInterviewAction } from "@/app/admin/(shell)/hiring/interviews/actions";
import { ConflictNotice } from "@/components/admin/hiring/ConflictNotice";
import { InterviewerPicker } from "@/components/admin/hiring/InterviewerPicker";
import { InterviewPlace } from "@/components/admin/hiring/InterviewPlace";
import { InterviewSlotPicker } from "@/components/admin/hiring/InterviewSlotPicker";
import { WizardStepper } from "@/components/admin/hiring/WizardStepper";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { INTERVIEW_DURATIONS, INTERVIEW_TIME_ZONES, interviewTypes, meetingProviders } from "@/config/hiring";
import { DEFAULT_TIME_ZONE } from "@/config/time";
import { useInterviewSlots } from "@/hooks/useInterviewSlots";
import { useToast } from "@/hooks/useToast";
import { formatInZone, zoneLabel } from "@/lib/dates";
import { roundProblem } from "@/lib/feedback";
import { interviewHref } from "@/lib/hiring-links";
import { fillTemplate } from "@/lib/hr-email-templates";
import { durationLabel, interviewTemplateValues, interviewWindow, isVideo, placeText } from "@/lib/interviews";
import { cn } from "@/lib/utils";
import type { ActionState } from "@/types/actions";
import type { InterviewWizardProps } from "@/types/hiring";
import { INTERVIEW_TYPES, type InterviewConflict, type InterviewType, type MeetingProvider } from "@/types/models/hiring";

const STEPS = ["Basics", "Interviewers", "Date and time", "Location", "Invitation"] as const;

/** Which step each field lives on, so a server error opens the step that needs fixing. */
const fieldStep: Record<string, number> = {
  title: 0,
  type: 0,
  round: 0,
  roundReason: 0,
  participantIds: 1,
  day: 2,
  time: 2,
  duration: 2,
  timeZone: 2,
  provider: 3,
  meetingUrl: 3,
  location: 3,
  instructions: 3,
  internalNotes: 3,
  emailSubject: 4,
  emailBody: 4,
};

/**
 * Books an interview in five steps: what it is, who interviews, when (with a warning when someone is already busy; on
 * Cal.com, one of its times, the booked ones disabled), where (video, with a link Cal.com makes or HR pastes, by phone or
 * on-site) and the invitation, filled from the template and editable before it goes.
 * Every field stays in one form, so nothing is lost moving between steps; Schedule saves once.
 */
export function InterviewWizard({ plan, team, requestKey, emailReady, calBooks, today }: InterviewWizardProps) {
  const router = useRouter();
  const toast = useToast();
  const [state, dispatch, pending] = useActionState<ActionState<string>, FormData>(scheduleInterviewAction.bind(null, plan.applicationId), null);
  const [step, setStep] = useState(0);
  const [problem, setProblem] = useState<string | null>(null);

  const [type, setType] = useState<InterviewType>(plan.nextRound === 1 ? "screening" : "technical");
  const [title, setTitle] = useState(interviewTypes[plan.nextRound === 1 ? "screening" : "technical"]);
  const [titleEdited, setTitleEdited] = useState(false);
  const [round, setRound] = useState(String(plan.nextRound));
  const [roundReason, setRoundReason] = useState("");
  const [people, setPeople] = useState<string[]>([]);
  const [day, setDay] = useState("");
  const [time, setTime] = useState("10:00");
  const [duration, setDuration] = useState("45");
  const [timeZone, setTimeZone] = useState(DEFAULT_TIME_ZONE);
  const [provider, setProvider] = useState<MeetingProvider>(calBooks ? "calcom" : "google_meet");
  const [meetingUrl, setMeetingUrl] = useState("");
  const [location, setLocation] = useState("");
  const [phone, setPhone] = useState(plan.phone ?? "");
  const [instructions, setInstructions] = useState("");
  const [send, setSend] = useState(emailReady);
  // HR's own wording, once they change the invitation; until then it follows the form.
  const [edited, setEdited] = useState<{ subject: string; body: string } | null>(null);
  const [conflicts, setConflicts] = useState<InterviewConflict[]>([]);
  const [seenState, setSeenState] = useState(state);
  const [attempt, setAttempt] = useState(0);

  // On Cal.com the time is one of its free ones, and the length is its event's rather than the one picked.
  const onCal = calBooks && provider === "calcom";
  const free = useInterviewSlots({ day, timeZone, cal: true, participantIds: people, enabled: onCal && step >= 2, attempt });
  const freeSlot = onCal ? free.slots.find((option) => option.time === time && !option.taken) : undefined;
  const length = freeSlot?.minutes ? String(freeSlot.minutes) : duration;
  const lengths = [...new Set([...INTERVIEW_DURATIONS, Number(length)])].sort((a, b) => a - b);

  const slot = useMemo(() => (day && time ? interviewWindow(day, time, Number(length), timeZone) : null), [day, time, length, timeZone]);
  const names = useMemo(() => team.filter((person) => people.includes(person.value)).map((person) => person.label), [team, people]);
  const inPerson = provider === "in_person";
  const byPhone = provider === "phone";
  const place = (byPhone ? phone : location).trim() || null;
  const goAhead = roundProblem(
    Number(round) || 1,
    plan.said.filter((item) => item.round === Number(round) - 1).map((item) => item.recommendation),
  );

  const draft = useMemo(() => {
    if (!slot) return null;
    const values = {
      ...plan.values,
      ...interviewTemplateValues(
        { title, round: Number(round) || 1, startsAt: slot.startsAt, endsAt: slot.endsAt, timeZone, provider, meetingUrl: onCal ? "{{meeting_link}}" : meetingUrl || null, location: place, instructions: instructions || null },
        names,
      ),
    };
    return { subject: fillTemplate(plan.template.subject, values), body: fillTemplate(plan.template.body, values) };
  }, [slot, plan, title, round, timeZone, provider, onCal, meetingUrl, place, instructions, names]);

  const subject = edited?.subject ?? draft?.subject ?? "";
  const body = edited?.body ?? draft?.body ?? "";
  const editEmail = (field: "subject" | "body", value: string) => setEdited({ subject, body, [field]: value });

  // Who else is busy then, checked once the time and interviewers settle.
  const checking = Boolean(slot && people.length);
  useEffect(() => {
    if (!checking) return;
    const timer = setTimeout(async () => {
      const result = await checkConflictsAction({ applicationId: plan.applicationId, participantIds: people, day, time, duration: length, timeZone });
      setConflicts(result.ok ? (result.data ?? []) : []);
    }, 400);
    return () => clearTimeout(timer);
  }, [checking, people, day, time, length, timeZone, plan.applicationId]);
  const shownConflicts = checking ? conflicts : [];

  // A new answer from the server: open the first step with a problem.
  if (state !== seenState) {
    setSeenState(state);
    // The time may have been taken meanwhile, so ask Cal.com again.
    if (state && !state.ok) setAttempt((current) => current + 1);
    if (state && !state.ok && state.fieldErrors) setStep(Math.min(...Object.keys(state.fieldErrors).map((field) => fieldStep[field] ?? 4)));
  }

  const booked = useEffectEvent((id: string, message: string | undefined) => {
    toast(message ?? "Interview booked.", "success");
    router.push(interviewHref(id));
  });
  useEffect(() => {
    if (state?.ok && state.data) booked(state.data, state.message);
  }, [state]);

  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {};
  const error = (field: string) => errors[field]?.[0];

  /** The checks that keep Next honest; the server checks everything again. */
  const stepProblem = (index: number): string | null => {
    if ((index === 2 || index === 3) && onCal) {
      if (!day) return "Pick a day.";
      if (free.status === "failed") return free.message ?? "Cal.com didn’t answer. Try again, or pick another place in the Location step.";
      if (free.status !== "ready") return "Still checking Cal.com’s times. Try again in a moment.";
      return freeSlot ? null : "Pick one of the free times.";
    }
    if (index === 0 && !title.trim()) return "Give the interview a title.";
    if (index === 0 && !(Number(round) >= 1)) return "Rounds start at 1.";
    if (index === 0 && goAhead && !roundReason.trim()) return `${goAhead} Say why you’re booking this round anyway.`;
    if (index === 1 && !people.length) return "Pick at least one interviewer.";
    if (index === 2 && !slot) return "Pick a date and a start time.";
    if (index === 2 && slot && slot.startsAt.getTime() < Date.now()) return "That time has already passed.";
    if (index === 3 && inPerson && !location.trim()) return "Add the address.";
    if (index === 3 && isVideo(provider) && !/^https:\/\/\S+$/i.test(meetingUrl.trim())) return "Paste the full meeting link, starting with https://";
    return null;
  };

  const next = () => {
    const found = stepProblem(step);
    setProblem(found);
    // Cal.com picked after a time it doesn't have: back to its times.
    if (found && step === 3 && onCal) setStep(2);
    if (!found) setStep((current) => Math.min(current + 1, STEPS.length - 1));
  };

  return (
    <form
      noValidate
      className="grid gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        if (step < STEPS.length - 1) {
          next();
          return;
        }
        const formData = new FormData(event.currentTarget);
        startTransition(() => dispatch(formData));
      }}
    >
      <input type="hidden" name="requestKey" value={requestKey} />
      <WizardStepper steps={STEPS} current={step} onPick={(index) => setStep(index)} />

      <div className="rounded-3xl bg-card p-6 shadow-soft ring-1 ring-line sm:p-8">
        <div hidden={step !== 0} className="grid gap-5 sm:grid-cols-2">
          <FormField label="Interview type" htmlFor="type" error={error("type")} required>
            <Select
              id="type"
              name="type"
              value={type}
              onChange={(event) => {
                const value = event.target.value as InterviewType;
                setType(value);
                if (!titleEdited) setTitle(interviewTypes[value]);
              }}
            >
              {INTERVIEW_TYPES.map((value) => (
                <option key={value} value={value}>
                  {interviewTypes[value]}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Round" htmlFor="round" error={error("round")} hint={plan.nextRound > 1 ? `Round ${plan.nextRound - 1} is already booked or done.` : undefined} required>
            <Input id="round" name="round" type="number" min={1} max={50} value={round} onChange={(event) => setRound(event.target.value)} aria-describedby="round-desc" />
          </FormField>
          <FormField label="Title" htmlFor="title" error={error("title")} hint="The candidate sees this." className="sm:col-span-2" required>
            <Input
              id="title"
              name="title"
              maxLength={120}
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                setTitleEdited(true);
              }}
              aria-describedby="title-desc"
            />
          </FormField>
          {goAhead ? (
            <FormField
              label={`Why book round ${round} anyway?`}
              htmlFor="roundReason"
              error={error("roundReason")}
              hint={`${goAhead} A next round normally waits for “Proceed”. Your reason is kept with the interview.`}
              className="sm:col-span-2"
              required
            >
              <Textarea
                id="roundReason"
                name="roundReason"
                rows={2}
                maxLength={500}
                value={roundReason}
                onChange={(event) => setRoundReason(event.target.value)}
                aria-describedby="roundReason-desc"
              />
            </FormField>
          ) : null}
        </div>

        <div hidden={step !== 1}>
          <InterviewerPicker legend={`Who interviews ${plan.candidateName}?`} team={team} people={people} error={error("participantIds")} onChange={setPeople} />
        </div>

        <div hidden={step !== 2} className="grid gap-5">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {onCal ? (
              <>
                <input type="hidden" name="day" value={day} />
                <input type="hidden" name="time" value={time} />
                <input type="hidden" name="duration" value={length} />
              </>
            ) : (
              <>
                <FormField label="Date" htmlFor="day" error={error("day")} required>
                  <Input id="day" name="day" type="date" min={today} value={day} onChange={(event) => setDay(event.target.value)} />
                </FormField>
                <FormField label="Start time" htmlFor="time" error={error("time")} required>
                  <Input id="time" name="time" type="time" step={300} value={time} onChange={(event) => setTime(event.target.value)} />
                </FormField>
                <FormField label="Length" htmlFor="duration" error={error("duration")} required>
                  <Select id="duration" name="duration" value={length} onChange={(event) => setDuration(event.target.value)}>
                    {lengths.map((minutes) => (
                      <option key={minutes} value={minutes}>
                        {durationLabel(minutes)}
                      </option>
                    ))}
                  </Select>
                </FormField>
              </>
            )}
            <FormField label="Time zone" htmlFor="timeZone" error={error("timeZone")} required>
              <Select id="timeZone" name="timeZone" value={timeZone} onChange={(event) => setTimeZone(event.target.value)}>
                {INTERVIEW_TIME_ZONES.map((zone) => (
                  <option key={zone} value={zone}>
                    {zone.replace("_", " ")}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>
          {onCal ? <InterviewSlotPicker id="cal-day" day={day} time={time} today={today} timeZone={timeZone} found={free} onDay={setDay} onTime={setTime} /> : null}
          {slot && (!onCal || freeSlot) ? (
            <p className="rounded-xl bg-ink-950/[0.03] px-4 py-3 text-sm text-ink-700 ring-1 ring-ink-950/[0.06] ring-inset">
              {plan.candidateName} sees <strong className="text-ink-950">{formatInZone(slot.startsAt, "weekdayLongDate", timeZone)}</strong>,{" "}
              {formatInZone(slot.startsAt, "time", timeZone)} to {formatInZone(slot.endsAt, "time", timeZone)} ({zoneLabel(slot.startsAt, timeZone)})
              {timeZone !== DEFAULT_TIME_ZONE ? ` · ${formatInZone(slot.startsAt, "time", DEFAULT_TIME_ZONE)} in London` : ""}.
            </p>
          ) : null}
          <ConflictNotice conflicts={shownConflicts} />
        </div>

        <div hidden={step !== 3} className="grid gap-5">
          <InterviewPlace provider={provider} onChange={setProvider} />
          {inPerson ? (
            <FormField label="Address" htmlFor="location" error={error("location")} required>
              <Textarea id="location" name="location" rows={3} maxLength={300} value={location} onChange={(event) => setLocation(event.target.value)} />
            </FormField>
          ) : byPhone ? (
            <FormField label="Number to call" htmlFor="location" error={error("location")} hint="From their application. The invitation says you’ll call them on it.">
              <Input id="location" name="location" type="tel" maxLength={60} value={phone} onChange={(event) => setPhone(event.target.value)} aria-describedby="location-desc" />
            </FormField>
          ) : onCal ? (
            <p className="rounded-xl bg-ink-950/[0.03] px-4 py-3 text-[13px] leading-5 text-ink-600 ring-1 ring-ink-950/[0.06] ring-inset">
              Cal.com makes the meeting link when you schedule, puts it in the calendar and emails {plan.candidateName} its own invite. The link goes in your
              invitation too.
            </p>
          ) : (
            <FormField
              label="Meeting link"
              htmlFor="meetingUrl"
              error={error("meetingUrl")}
              hint={
                provider === "calcom"
                  ? "Cal.com isn’t connected here (its settings and CALCOM_API_KEY), so make the booking there and paste its link."
                  : `Create the meeting in ${meetingProviders[provider].label} and paste its link here. Nothing is created for you.`
              }
              required
            >
              <Input
                id="meetingUrl"
                name="meetingUrl"
                type="url"
                inputMode="url"
                maxLength={500}
                placeholder={meetingProviders[provider].placeholder}
                value={meetingUrl}
                onChange={(event) => setMeetingUrl(event.target.value)}
                aria-describedby="meetingUrl-desc"
              />
            </FormField>
          )}
          <FormField label="Notes for the candidate (optional)" htmlFor="instructions" error={error("instructions")} hint="E.g. what to prepare. Shown in the invitation and on their page.">
            <Textarea id="instructions" name="instructions" rows={3} maxLength={2000} value={instructions} onChange={(event) => setInstructions(event.target.value)} aria-describedby="instructions-desc" />
          </FormField>
          <FormField label="Internal notes (optional)" htmlFor="internalNotes" error={error("internalNotes")} hint="Only the team sees these.">
            <Textarea id="internalNotes" name="internalNotes" rows={3} maxLength={4000} aria-describedby="internalNotes-desc" />
          </FormField>
        </div>

        <div hidden={step !== 4} className="grid gap-5">
          <dl className="grid gap-x-6 gap-y-2.5 rounded-xl bg-ink-950/[0.03] p-4 text-sm ring-1 ring-ink-950/[0.06] ring-inset sm:grid-cols-[140px_minmax(0,1fr)]">
            <dt className="text-ink-500">Candidate</dt>
            <dd className="text-ink-900">
              {plan.candidateName} · {plan.jobTitle}
            </dd>
            <dt className="text-ink-500">Interview</dt>
            <dd className="text-ink-900">
              {title} · round {round} · {interviewTypes[type]}
            </dd>
            <dt className="text-ink-500">Interviewers</dt>
            <dd className="text-ink-900">{names.join(", ") || "—"}</dd>
            <dt className="text-ink-500">When</dt>
            <dd className="text-ink-900">{slot ? `${formatInZone(slot.startsAt, "weekdayLongDate", timeZone)}, ${formatInZone(slot.startsAt, "time", timeZone)} (${zoneLabel(slot.startsAt, timeZone)})` : "—"}</dd>
            <dt className="text-ink-500">Where</dt>
            <dd className="break-all text-ink-900">{onCal ? "Cal.com: the link is made when you schedule" : (placeText({ provider, location: place, meetingUrl }) || "—")}</dd>
          </dl>

          <label className={cn("flex items-start gap-2.5 text-sm", !emailReady && "opacity-60")}>
            <Checkbox name="send" checked={send} disabled={!emailReady} onChange={(event) => setSend(event.target.checked)} className="mt-0.5" />
            <span>
              <span className="font-medium text-ink-900">Email the invitation to {plan.candidateEmail}</span>
              <span className="block text-ink-500">
                {emailReady ? "It includes a link to confirm or ask for another time, and a button to join." : "Email isn’t set up yet (RESEND_API_KEY and EMAIL_FROM), so nothing can be sent."}
              </span>
            </span>
          </label>

          {send ? (
            <div className="grid gap-4">
              <FormField label="Subject" htmlFor="emailSubject" error={error("emailSubject")} required>
                <Input
                  id="emailSubject"
                  name="emailSubject"
                  maxLength={200}
                  value={subject}
                  onChange={(event) => editEmail("subject", event.target.value)}
                />
              </FormField>
              <FormField
                label="Message"
                htmlFor="emailBody"
                error={error("emailBody")}
                hint={onCal ? "{{meeting_link}} becomes the Cal.com link when it is sent." : undefined}
                required
              >
                <Textarea
                  id="emailBody"
                  name="emailBody"
                  rows={14}
                  maxLength={10000}
                  value={body}
                  onChange={(event) => editEmail("body", event.target.value)}
                />
              </FormField>
              {edited ? (
                <Button type="button" variant="ghost" size="sm" className="justify-self-start" onClick={() => setEdited(null)}>
                  <RotateCcw aria-hidden="true" /> Back to the template’s wording
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {problem || (state && !state.ok) ? (
        <p className="text-sm text-danger-600" role="alert">
          {problem ?? (state && !state.ok ? state.message : null)}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button type="button" variant="ghost" disabled={step === 0 || pending} onClick={() => setStep((current) => Math.max(current - 1, 0))}>
          <ArrowLeft aria-hidden="true" /> Back
        </Button>
        {step < STEPS.length - 1 ? (
          <Button type="submit">
            Next <ArrowRight aria-hidden="true" />
          </Button>
        ) : (
          <Button type="submit" disabled={pending}>
            <CalendarCheck aria-hidden="true" /> {pending ? "Booking…" : send ? "Schedule and send invitation" : "Schedule interview"}
          </Button>
        )}
      </div>
    </form>
  );
}
