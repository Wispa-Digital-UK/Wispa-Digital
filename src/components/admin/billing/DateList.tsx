import type { DateListProps } from "@/types/billing";
import { LocalTime } from "@/components/ui/LocalTime";

/** "Sent 15 Dec 2026, 18:08" lines; dates that haven't happened are left out. */
export function DateList({ dates }: DateListProps) {
  const shown = dates.filter((date) => date.value);
  if (!shown.length) return null;
  return (
    <dl className="grid gap-1.5 border-t border-line pt-3 text-[13px]">
      {shown.map((date) => (
        <div key={date.label} className="flex justify-between gap-3">
          <dt className="text-ink-500">{date.label}</dt>
          <dd className="text-right text-ink-900"><LocalTime value={date.value} /></dd>
        </div>
      ))}
    </dl>
  );
}
