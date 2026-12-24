import { AlertTriangle } from "lucide-react";
import { LocalTime } from "@/components/ui/LocalTime";
import type { ConflictNoticeProps } from "@/types/hiring";

/** Other interviews at the same time for the same people: a warning, not a block. */
export function ConflictNotice({ conflicts }: ConflictNoticeProps) {
  if (!conflicts.length) return null;
  return (
    <div className="rounded-xl bg-warning-50 p-4 text-sm ring-1 ring-warning-500/30 ring-inset" role="status">
      <p className="flex items-center gap-2 font-medium text-ink-900">
        <AlertTriangle className="size-4 text-warning-600" aria-hidden="true" /> Someone is already busy then
      </p>
      <ul className="mt-2 grid gap-1.5 text-ink-700">
        {conflicts.map((conflict) => (
          <li key={conflict.id}>
            {conflict.people.join(", ")}: {conflict.title} with {conflict.candidateName}, <LocalTime value={conflict.startsAt} format="weekdayDateTime" withZone />
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-ink-500">You can still book it.</p>
    </div>
  );
}
