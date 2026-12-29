"use client";

import { CalendarCheck } from "lucide-react";
import { useState } from "react";
import { scheduleInterviewAction } from "@/app/admin/(shell)/hiring/interviews/actions";
import { BulkTimeRow } from "@/components/admin/hiring/BulkTimeRow";
import { InterviewPlace } from "@/components/admin/hiring/InterviewPlace";
import { InterviewerPicker } from "@/components/admin/hiring/InterviewerPicker";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/Checkbox";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { LinkButton } from "@/components/ui/LinkButton";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { atsStages } from "@/config/ats";
import { INTERVIEW_DURATIONS, INTERVIEW_TIME_ZONES, interviewTypes, meetingProviders } from "@/config/hiring";
import { DEFAULT_TIME_ZONE } from "@/config/time";
import { useInterviewSlots } from "@/hooks/useInterviewSlots";
import { useToast } from "@/hooks/useToast";
import { hiringPaths } from "@/lib/hiring-links";
import { shareSlots } from "@/lib/interview-slots";
import { durationLabel, isVideo } from "@/lib/interviews";
import type { ActionResult } from "@/types/actions";
import type { BulkBooking, BulkCandidate, BulkInterviewFormProps } from "@/types/hiring";
import { INTERVIEW_TYPES, type InterviewType, type MeetingProvider } from "@/types/models/hiring";

/** The first field's problem when there is one: this form has no per-candidate fields to show it on. */
const reason = (result: ActionResult<string>) => (result.ok ? "" : (Object.values(result.fieldErrors ?? {})[0]?.[0] ?? result.message));

/**
 * Books one interview each for several candidates: same interviewers, day and place, one time apiece, handed out from
 * the day's free ones and changeable. They are booked one after another, so a time that was just taken stops only that
 * candidate, who stays on the page to try again. Everyone gets their own invitation.
 */
export function BulkInterviewForm({ plan, team, emailReady, calBooks, today }: BulkInterviewFormProps) {
  const toast = useToast();
  const [ticked, setTicked] = useState(() => plan.candidates.filter((candidate) => candidate.status === "interviewing" && !candidate.problem).map((candidate) => candidate.id));
  const [type, setType] = useState<InterviewType>("screening");
  const [title, setTitle] = useState(interviewTypes.screening);
  const [titleEdited, setTitleEdited] = useState(false);
  const [people, setPeople] = useState<string[]>([]);
  const [provider, setProvider] = useState<MeetingProvider>(calBooks ? "calcom" : "google_meet");
  const [meetingUrl, setMeetingUrl] = useState("");
  const [location, setLocation] = useState("");
  const [day, setDay] = useState("");
  const [duration, setDuration] = useState(30);
  const [timeZone, setTimeZone] = useState(DEFAULT_TIME_ZONE);
  const [instructions, setInstructions] = useState("");
  const [send, setSend] = useState(emailReady);
  const [subject, setSubject] = useState(plan.template.subject);
  const [body, setBody] = useState(plan.template.body);
  const [picks, setPicks] = useState<Record<string, string>>({});
  const [bookings, setBookings] = useState<Record<string, BulkBooking>>({});
  const [running, setRunning] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [problem, setProblem] = useState<string | null>(null);

  const inPerson = provider === "in_person";
  const onCal = calBooks && provider === "calcom";
  const found = useInterviewSlots({ day, timeZone, cal: onCal, participantIds: people, duration, enabled: Boolean(day), attempt });

  const isBooked = (candidate: BulkCandidate) => bookings[candidate.id]?.status === "booked";
  const chosen = plan.candidates.filter((candidate) => ticked.includes(candidate.id));
  const waiting = chosen.filter((candidate) => !isBooked(candidate));
  const times = shareSlots(
    waiting.map((candidate) => candidate.id),
    picks,
    found.slots,
    duration,
  );
  const jobs = waiting.flatMap((candidate) => {
    const slot = found.slots.find((option) => option.time === times[candidate.id]);
    return slot ? [{ candidate, slot }] : [];
  });
  const anyBooked = plan.candidates.some(isBooked);

  const findProblem = (): string | null => {
    if (!waiting.length) return "Tick at least one candidate.";
    if (!title.trim()) return "Give the interview a title.";
    if (!people.length) return "Pick at least one interviewer.";
    if (inPerson && !location.trim()) return "Add the address.";
    if (isVideo(provider) && !onCal && !/^https:\/\/\S+$/i.test(meetingUrl.trim())) return "Paste the full meeting link, starting with https://";
    if (!day) return "Pick a day.";
    if (found.status === "failed") return found.message ?? "The times couldn’t be loaded. Pick the day again.";
    if (found.status !== "ready") return "Still checking the times. Try again in a moment.";
    if (!jobs.length) return "No free times that day. Try another day.";
    if (send && (!subject.trim() || !body.trim())) return "The invitation needs a subject and a message.";
    return null;
  };

  const book = async () => {
    const wrong = findProblem();
    setProblem(wrong);
    if (wrong) return;
    setRunning(true);
    // Times stay as shown while the list empties; otherwise the rest would move up into those just booked.
    setPicks(Object.fromEntries(jobs.map(({ candidate, slot }) => [candidate.id, slot.time])));
    let done = 0;
    for (const { candidate, slot } of jobs) {
      const mark = (booking: BulkBooking) => setBookings((current) => ({ ...current, [candidate.id]: booking }));
      mark({ status: "booking" });
      const form = new FormData();
      const fields = {
        requestKey: candidate.requestKey,
        title,
        type,
        round: candidate.nextRound,
        day,
        time: slot.time,
        duration: slot.minutes ?? duration,
        timeZone,
        provider,
        meetingUrl: onCal || !isVideo(provider) ? "" : meetingUrl,
        location: inPerson ? location : provider === "phone" ? (candidate.phone ?? "") : "",
        instructions,
        emailSubject: subject,
        emailBody: body,
      };
      for (const [name, value] of Object.entries(fields)) form.set(name, String(value));
      for (const person of people) form.append("participantIds", person);
      if (send) form.set("send", "on");
      const result = await scheduleInterviewAction(candidate.id, null, form).catch(
        (): ActionResult<string> => ({ ok: false, message: "The site didn’t answer. Check the interviews list, then try again." }),
      );
      if (result.ok && result.data) {
        done += 1;
        mark({ status: "booked", interviewId: result.data, note: `${slot.time} · ${result.message ?? "Interview booked."}` });
      } else {
        mark({ status: "failed", message: reason(result) });
      }
    }
    setRunning(false);
    setAttempt((current) => current + 1);
    toast(`${done} of ${jobs.length} interview${jobs.length === 1 ? "" : "s"} booked.`, done === jobs.length ? "success" : "error");
  };

  return (
    <form
      noValidate
      className="grid gap-5"
      onChange={() => setProblem(null)}
      onSubmit={(event) => {
        event.preventDefault();
        void book();
      }}
    >
      <Card>
        <CardHeader title="Candidates" description="Those in Interviewing are ticked. Anyone with an interview still to come isn’t listed." />
        <CardBody>
          <fieldset disabled={running}>
            <legend className="sr-only">Who to interview</legend>
            <ul className="grid max-h-80 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {plan.candidates.map((candidate) => (
                <li key={candidate.id}>
                  <label className="flex cursor-pointer items-center gap-3 rounded-xl px-3.5 py-3 text-sm ring-1 ring-line ring-inset has-checked:bg-accent-500/[0.06] has-checked:ring-accent-500/40">
                    <Checkbox
                      checked={ticked.includes(candidate.id)}
                      disabled={isBooked(candidate) || Boolean(candidate.problem)}
                      onChange={(event) => setTicked((current) => (event.target.checked ? [...current, candidate.id] : current.filter((id) => id !== candidate.id)))}
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-ink-900">{candidate.name}</span>
                      <span className="block truncate text-xs text-ink-500">
                        {candidate.jobTitle} · {isBooked(candidate) ? "Booked" : atsStages[candidate.status].label}
                      </span>
                      {candidate.problem ? <span className="mt-0.5 block text-xs text-warning-700">{candidate.problem} Book them on their own.</span> : null}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="The interview" description="The same for everyone. Each candidate’s round follows from the ones they have done." />
        <CardBody>
          <fieldset disabled={running} className="grid gap-5 sm:grid-cols-2">
            <legend className="sr-only">The interview</legend>
            <FormField label="Interview type" htmlFor="type" required>
              <Select
                id="type"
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
            <FormField label="Title" htmlFor="title" hint="Candidates see this." required>
              <Input
                id="title"
                maxLength={120}
                value={title}
                onChange={(event) => {
                  setTitle(event.target.value);
                  setTitleEdited(true);
                }}
                aria-describedby="title-desc"
              />
            </FormField>
            <InterviewPlace provider={provider} onChange={setProvider} />
            {onCal ? (
              <p className="self-end pb-2.5 text-[13px] leading-5 text-ink-500">Cal.com makes a separate meeting link for each candidate and emails them its own invite too.</p>
            ) : provider === "phone" ? (
              <p className="self-end pb-2.5 text-[13px] leading-5 text-ink-500">Everyone is called on the number from their own application.</p>
            ) : inPerson ? (
              <FormField label="Address" htmlFor="location" required>
                <Textarea id="location" rows={2} maxLength={300} value={location} onChange={(event) => setLocation(event.target.value)} />
              </FormField>
            ) : (
              <FormField label="Meeting link" htmlFor="meetingUrl" hint="Everyone gets this same link, each for their own time." required>
                <Input
                  id="meetingUrl"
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
          </fieldset>
          <div className="mt-6">
            <InterviewerPicker legend="Who interviews them?" team={team} people={people} disabled={running} onChange={setPeople} />
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Times" description="Everyone gets the next free time; change any of them. Booked times are listed but can’t be picked." />
        <CardBody className="grid gap-5">
          <fieldset disabled={running} className="grid gap-5 sm:grid-cols-3">
            <legend className="sr-only">Day and time zone</legend>
            <FormField label="Date" htmlFor="day" required>
              <Input id="day" type="date" min={today} value={day} onChange={(event) => setDay(event.target.value)} />
            </FormField>
            <FormField label="Time zone" htmlFor="timeZone" required>
              <Select id="timeZone" value={timeZone} onChange={(event) => setTimeZone(event.target.value)}>
                {INTERVIEW_TIME_ZONES.map((zone) => (
                  <option key={zone} value={zone}>
                    {zone.replace("_", " ")}
                  </option>
                ))}
              </Select>
            </FormField>
            {onCal ? null : (
              <FormField label="Length" htmlFor="duration" required>
                <Select id="duration" value={duration} onChange={(event) => setDuration(Number(event.target.value))}>
                  {INTERVIEW_DURATIONS.map((minutes) => (
                    <option key={minutes} value={minutes}>
                      {durationLabel(minutes)}
                    </option>
                  ))}
                </Select>
              </FormField>
            )}
          </fieldset>
          {found.status === "ready" || running || anyBooked ? (
            <ul className="divide-y divide-line rounded-xl ring-1 ring-line ring-inset">
              {chosen.map((candidate) => (
                <BulkTimeRow
                  key={candidate.id}
                  candidate={candidate}
                  time={times[candidate.id] ?? null}
                  slots={found.slots}
                  others={jobs.filter((job) => job.candidate.id !== candidate.id).map((job) => ({ slot: job.slot, name: job.candidate.name }))}
                  minutes={duration}
                  booking={bookings[candidate.id]}
                  disabled={running}
                  onPick={(time) => setPicks((current) => ({ ...current, [candidate.id]: time }))}
                />
              ))}
            </ul>
          ) : null}
          {found.status === "failed" ? (
            <p className="text-[13px] text-danger-600" role="alert">
              {found.message}
            </p>
          ) : found.status !== "ready" ? (
            <p className="text-[13px] text-ink-500" aria-live="polite">
              {found.status === "loading" ? "Checking the times…" : "Pick a day to give everyone a time."}
            </p>
          ) : null}
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Invitation" description="Each candidate gets their own email; nobody sees the others." />
        <CardBody>
          <fieldset disabled={running} className="grid gap-4">
            <legend className="sr-only">Invitation</legend>
            <FormField label="Notes for the candidates (optional)" htmlFor="instructions" hint="E.g. what to prepare. Shown in the invitation and on their page.">
              <Textarea id="instructions" rows={2} maxLength={2000} value={instructions} onChange={(event) => setInstructions(event.target.value)} aria-describedby="instructions-desc" />
            </FormField>
            <label className="flex items-start gap-2.5 text-sm">
              <Checkbox checked={send} disabled={!emailReady} onChange={(event) => setSend(event.target.checked)} className="mt-0.5" />
              <span>
                <span className="font-medium text-ink-900">Email everyone their invitation</span>
                {emailReady ? null : <span className="block text-ink-500">Email isn’t set up yet (RESEND_API_KEY and EMAIL_FROM), so nothing can be sent.</span>}
              </span>
            </label>
            {send ? (
              <>
                <FormField label="Subject" htmlFor="emailSubject" required>
                  <Input id="emailSubject" maxLength={200} value={subject} onChange={(event) => setSubject(event.target.value)} />
                </FormField>
                <FormField label="Message" htmlFor="emailBody" hint="The {{names}} in brackets are filled in for each candidate when it is sent." required>
                  <Textarea id="emailBody" rows={14} maxLength={10000} value={body} onChange={(event) => setBody(event.target.value)} aria-describedby="emailBody-desc" />
                </FormField>
              </>
            ) : null}
          </fieldset>
        </CardBody>
      </Card>

      {problem ? (
        <p className="text-sm text-danger-600" role="alert">
          {problem}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-end gap-3">
        {running ? <p className="mr-auto text-[13px] text-ink-500">Booking one after another. Keep this page open until it finishes.</p> : null}
        {anyBooked && !running ? (
          <LinkButton href={hiringPaths.interviews} variant="secondary">
            See all interviews
          </LinkButton>
        ) : null}
        {waiting.length || !anyBooked ? (
          <Button type="submit" disabled={running}>
            <CalendarCheck aria-hidden="true" />
            {running ? "Booking…" : `Schedule ${jobs.length || waiting.length} interview${(jobs.length || waiting.length) === 1 ? "" : "s"}${send ? " and send invitations" : ""}`}
          </Button>
        ) : null}
      </div>
    </form>
  );
}
