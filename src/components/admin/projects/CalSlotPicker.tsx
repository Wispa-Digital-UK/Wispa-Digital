"use client";

import { useEffect, useState } from "react";
import { calSlotsAction } from "@/app/admin/(shell)/projects/actions";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { useFieldError } from "@/hooks/useFieldError";
import { cn } from "@/lib/utils";
import type { CalSlotsState } from "@/types/calcom";

/** Today in the browser's own time zone, as YYYY-MM-DD (what a date input takes). */
const localDay = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const timeLabel = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

/**
 * Picks a free time on Cal.com: a day, then one of the times Cal.com says can be booked that day (its working hours,
 * the calendar and the event's notice already applied), shown in the browser's time zone. Posts it as `startsAt`.
 */
export function CalSlotPicker() {
  const error = useFieldError("startsAt");
  const [today] = useState(() => localDay(new Date()));
  const [timeZone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone);
  const [day, setDay] = useState(today);
  const [picked, setPicked] = useState<string | null>(null);
  const [state, setState] = useState<CalSlotsState>({ status: "loading" });

  useEffect(() => {
    let current = true;
    calSlotsAction(day, timeZone).then(
      (result) => {
        if (!current) return;
        setState(result.ok ? { status: "ready", slots: result.data ?? [] } : { status: "failed", message: result.message });
      },
      () => current && setState({ status: "failed", message: "Couldn’t reach Cal.com. Try again in a moment." }),
    );
    return () => {
      current = false;
    };
  }, [day, timeZone]);

  const changeDay = (value: string) => {
    setDay(value);
    setPicked(null);
    setState({ status: "loading" });
  };

  return (
    <div className="grid gap-4">
      <FormField label="Day" htmlFor="meeting-day" required hint={`Times are in your time zone (${timeZone}).`}>
        <Input id="meeting-day" type="date" value={day} min={today} onChange={(event) => event.target.value && changeDay(event.target.value)} />
      </FormField>
      <div>
        <p className="mb-2 text-[13px] font-medium text-ink-800">
          Free times<span className="ml-0.5 text-danger-600" aria-hidden="true">*</span>
        </p>
        <input type="hidden" name="startsAt" value={picked ?? ""} />
        {state.status === "loading" ? (
          <p className="text-[13px] text-ink-500" aria-live="polite">
            Checking Cal.com…
          </p>
        ) : state.status === "failed" ? (
          <p className="text-[13px] text-danger-600" role="alert">
            {state.message}
          </p>
        ) : state.slots.length === 0 ? (
          <p className="text-[13px] text-ink-500" aria-live="polite">
            No free times that day (outside working hours, or fully booked). Try another day.
          </p>
        ) : (
          <div role="radiogroup" aria-label="Free times" className="grid max-h-48 grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
            {state.slots.map((slot) => (
              <button
                key={slot}
                type="button"
                role="radio"
                aria-checked={picked === slot}
                onClick={() => setPicked(slot)}
                className={cn(
                  "h-9 rounded-lg border text-[13px] font-medium tabular-nums transition-colors duration-150",
                  picked === slot ? "border-teal-400 bg-teal-400 text-on-accent" : "border-line bg-card text-ink-800 hover:border-ink-300",
                )}
              >
                {timeLabel(slot)}
              </button>
            ))}
          </div>
        )}
        {error ? (
          <p className="mt-2 text-[13px] text-danger-600" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}
