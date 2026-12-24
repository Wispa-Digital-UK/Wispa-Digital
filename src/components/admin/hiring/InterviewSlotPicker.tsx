import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { durationLabel } from "@/lib/interviews";
import { cn } from "@/lib/utils";
import type { InterviewSlotPickerProps } from "@/types/hiring";

/**
 * A day and its Cal.com times, on the clocks of the interview's zone. Booked times stay in view, struck through and
 * disabled, with whose they are on hover. The form holds what is picked.
 */
export function InterviewSlotPicker({ id, day, time, today, timeZone, found, onDay, onTime }: InterviewSlotPickerProps) {
  const free = found.slots.filter((slot) => !slot.taken);
  const booked = found.slots.length - free.length;
  const minutes = free.find((slot) => slot.minutes)?.minutes;
  return (
    <div className="grid gap-4">
      <FormField label="Day" htmlFor={id} hint={`Times are on the clocks of ${timeZone.replace("_", " ")}.`} required>
        <Input id={id} type="date" min={today} value={day} onChange={(event) => event.target.value && onDay(event.target.value)} aria-describedby={`${id}-desc`} className="sm:max-w-60" />
      </FormField>
      <div>
        <p className="mb-2 text-[13px] font-medium text-ink-800">
          Times on Cal.com
          {found.status === "ready" ? (
            <span className="font-normal text-ink-500">
              {minutes ? ` · ${durationLabel(minutes)} each` : ""} · {free.length} free{booked ? `, ${booked} booked` : ""}
            </span>
          ) : null}
        </p>
        {found.status === "failed" ? (
          <p className="text-[13px] text-danger-600" role="alert">
            {found.message}
          </p>
        ) : found.status !== "ready" ? (
          <p className="text-[13px] text-ink-500" aria-live="polite">
            {found.status === "loading" ? "Checking Cal.com…" : "Pick a day to see its free times."}
          </p>
        ) : !found.slots.length ? (
          <p className="text-[13px] text-ink-500" aria-live="polite">
            No free times that day (outside working hours, or fully booked). Try another day.
          </p>
        ) : (
          <div role="radiogroup" aria-label="Times" className="grid max-h-48 grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-5 lg:grid-cols-6">
            {found.slots.map((slot) => (
              <button
                key={slot.time}
                type="button"
                role="radio"
                aria-checked={!slot.taken && time === slot.time}
                aria-label={slot.taken ? `${slot.time}, booked: ${slot.taken}` : undefined}
                title={slot.taken ? `Booked: ${slot.taken}` : undefined}
                disabled={Boolean(slot.taken)}
                onClick={() => onTime(slot.time)}
                className={cn(
                  "h-9 rounded-lg border text-[13px] font-medium tabular-nums transition-colors duration-150",
                  slot.taken
                    ? "cursor-not-allowed border-line bg-ink-950/[0.04] text-ink-400 line-through"
                    : time === slot.time
                      ? "border-teal-400 bg-teal-400 text-on-accent"
                      : "border-line bg-card text-ink-800 hover:border-ink-300",
                )}
              >
                {slot.time}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
