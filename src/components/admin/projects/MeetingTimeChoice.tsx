"use client";

import { CalendarCheck, PenLine } from "lucide-react";
import { useState } from "react";
import { DateTimeField, SelectField, TextField } from "@/components/admin/fields";
import { CalSlotPicker } from "@/components/admin/projects/CalSlotPicker";
import { cn } from "@/lib/utils";
import type { MeetingTimeChoiceProps } from "@/types/admin";
import type { MeetingAddedBy } from "@/types/calcom";

const choices = [
  { value: "cal", label: "Book on Cal.com", icon: CalendarCheck },
  { value: "hand", label: "Add by hand", icon: PenLine },
] as const;

/**
 * When a new meeting is, two ways: a free slot on Cal.com (which makes the Google Meet link and sends the client the
 * invite), or by hand for a call set up elsewhere (any time, its own link). Posts the choice as `via`.
 */
export function MeetingTimeChoice({ lengthOptions }: MeetingTimeChoiceProps) {
  const [via, setVia] = useState<MeetingAddedBy>("cal");
  return (
    <>
      <input type="hidden" name="via" value={via} />
      <div role="radiogroup" aria-label="How to schedule it" className="inline-flex h-10 w-fit items-center gap-1 rounded-full bg-card p-1 shadow-soft ring-1 ring-line">
        {choices.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={via === value}
            onClick={() => setVia(value)}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition-colors duration-150",
              via === value ? "bg-teal-400 text-on-accent shadow-[0_0_16px_rgb(45_212_191/0.35)]" : "text-ink-600 hover:text-ink-950",
            )}
          >
            <Icon className="size-3.5" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
      {via === "cal" ? (
        <>
          <CalSlotPicker />
          <p className="rounded-xl bg-ink-50 px-4 py-3 text-[13px] leading-5 text-ink-600">
            Cal.com books it with the event’s own length, makes the Google Meet link, puts it in the calendar and emails the client the invite. It shows in
            their portal with a Join button.
          </p>
        </>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <DateTimeField name="startsAt" label="Starts" required defaultValue={null} />
            <SelectField name="minutes" label="Length" options={lengthOptions} defaultValue="30" required />
          </div>
          <TextField
            name="meetingUrl"
            label="Join link"
            type="url"
            maxLength={500}
            placeholder="https://meet.google.com/…"
            hint="For a call set up elsewhere: paste its link, and the client gets it by email and in their portal."
          />
        </>
      )}
    </>
  );
}
