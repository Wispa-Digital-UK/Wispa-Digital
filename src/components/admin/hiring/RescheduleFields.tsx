"use client";

import { useState } from "react";
import { SelectField, SwitchField, TextareaField, TextField } from "@/components/admin/fields";
import { InterviewPlace } from "@/components/admin/hiring/InterviewPlace";
import { InterviewSlotPicker } from "@/components/admin/hiring/InterviewSlotPicker";
import { INTERVIEW_DURATIONS, INTERVIEW_TIME_ZONES, meetingProviders } from "@/config/hiring";
import { useInterviewSlots } from "@/hooks/useInterviewSlots";
import { durationLabel } from "@/lib/interviews";
import type { RescheduleFieldsProps } from "@/types/hiring";
import type { MeetingProvider } from "@/types/models/hiring";

/**
 * A new time and, if it changed, a new place; the link field or the address follows the choice of place. On Cal.com
 * the time is one of its free ones, and it keeps or makes the link itself.
 */
export function RescheduleFields({ day, time, duration, timeZone, provider, meetingUrl, location, phone, emailReady, interviewId, calBooks, today }: RescheduleFieldsProps) {
  const [place, setPlace] = useState<MeetingProvider>(provider);
  const [zone, setZone] = useState(timeZone);
  const [picked, setPicked] = useState({ day, time });
  const onCal = calBooks && place === "calcom";
  const free = useInterviewSlots({ day: picked.day, timeZone: zone, cal: true, enabled: onCal, interviewId });
  const length = free.slots.find((slot) => slot.time === picked.time && !slot.taken)?.minutes ?? duration;
  const durations = INTERVIEW_DURATIONS.includes(duration as (typeof INTERVIEW_DURATIONS)[number]) ? INTERVIEW_DURATIONS : [...INTERVIEW_DURATIONS, duration].sort((a, b) => a - b);
  const zones = (INTERVIEW_TIME_ZONES as readonly string[]).includes(timeZone) ? INTERVIEW_TIME_ZONES : [timeZone, ...INTERVIEW_TIME_ZONES];
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        {onCal ? (
          <>
            <input type="hidden" name="day" value={picked.day} />
            <input type="hidden" name="time" value={picked.time} />
            <input type="hidden" name="duration" value={length} />
          </>
        ) : (
          <>
            <TextField name="day" label="Date" type="date" defaultValue={picked.day} required />
            <TextField name="time" label="Start time" defaultValue={picked.time} placeholder="HH:MM" required />
            <SelectField name="duration" label="Length" defaultValue={String(duration)} options={durations.map((minutes) => ({ value: String(minutes), label: durationLabel(minutes) }))} />
          </>
        )}
        <SelectField name="timeZone" label="Time zone" defaultValue={timeZone} options={zones.map((option) => ({ value: option, label: option.replace("_", " ") }))} onChange={setZone} />
      </div>
      <InterviewPlace id="move-provider" provider={place} onChange={setPlace} />
      {place === "in_person" ? (
        <TextareaField name="location" label="Address" defaultValue={provider === "in_person" ? location : null} rows={3} maxLength={300} required />
      ) : place === "phone" ? (
        <TextField name="location" label="Number to call" type="tel" defaultValue={provider === "phone" ? location : phone} maxLength={60} />
      ) : onCal ? (
        <>
          <InterviewSlotPicker
            id="move-day"
            day={picked.day}
            time={picked.time}
            today={today}
            timeZone={zone}
            found={free}
            onDay={(value) => setPicked((current) => ({ ...current, day: value }))}
            onTime={(value) => setPicked((current) => ({ ...current, time: value }))}
          />
          <p className="text-[13px] text-ink-500">Cal.com updates the calendar and emails the candidate itself.</p>
        </>
      ) : (
        <TextField name="meetingUrl" label="Meeting link" type="url" defaultValue={meetingUrl} placeholder={meetingProviders[place].placeholder} maxLength={500} required />
      )}
      <SwitchField
        name="notify"
        label="Email the new time to the candidate"
        description={emailReady ? "They confirm again from the link in the email." : "Email isn’t set up yet, so nothing can be sent."}
        defaultChecked={emailReady}
      />
    </>
  );
}
