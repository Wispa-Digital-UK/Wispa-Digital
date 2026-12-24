import { Check, Loader2 } from "lucide-react";
import Link from "next/link";
import { Select } from "@/components/ui/Select";
import { interviewHref } from "@/lib/hiring-links";
import { slotsOverlap } from "@/lib/interview-slots";
import type { BulkTimeRowProps } from "@/types/hiring";

/** One candidate's time among several: booked times and those given to the others are listed but can't be picked. */
export function BulkTimeRow({ candidate, time, slots, others, minutes, booking, disabled, onPick }: BulkTimeRowProps) {
  const booked = booking?.status === "booked";
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
      <div className="min-w-0 flex-1 basis-48">
        <p className="truncate text-sm font-medium text-ink-950">{candidate.name}</p>
        <p className="truncate text-xs text-ink-500">
          {candidate.jobTitle} · round {candidate.nextRound} · {candidate.email}
        </p>
        {booking?.status === "failed" ? (
          <p className="mt-1 text-[13px] text-danger-600" role="alert">
            Not booked: {booking.message}
          </p>
        ) : null}
      </div>
      {booked ? (
        <p className="flex items-center gap-2 text-[13px] text-ink-700" role="status">
          <Check className="size-4 shrink-0 text-success-600" aria-hidden="true" /> {booking.note}
          <Link href={interviewHref(booking.interviewId)} className="font-medium text-accent-700 hover:underline">
            Open
          </Link>
        </p>
      ) : booking?.status === "booking" ? (
        <p className="flex items-center gap-2 text-[13px] text-ink-500" role="status">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Booking {time}…
        </p>
      ) : time ? (
        <Select aria-label={`Time for ${candidate.name}`} value={time} disabled={disabled} onChange={(event) => onPick(event.target.value)} className="w-full sm:w-60">
          {slots.map((slot) => {
            const holder = slot.taken ?? others.find((other) => slotsOverlap(slot, other.slot, minutes))?.name;
            return (
              <option key={slot.time} value={slot.time} disabled={Boolean(holder)}>
                {slot.time}
                {slot.taken ? ` · booked (${slot.taken})` : holder ? ` · ${holder}` : ""}
              </option>
            );
          })}
        </Select>
      ) : (
        <p className="text-[13px] text-warning-700">No free time left that day. Book them on another day.</p>
      )}
    </li>
  );
}
