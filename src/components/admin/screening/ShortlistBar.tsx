"use client";

import { BookmarkCheck, Hourglass, X } from "lucide-react";
import { sortNewAction } from "@/app/admin/(shell)/hiring/filtered/actions";
import { CompareButton } from "@/components/admin/hiring/CompareButton";
import { ReasonDialog } from "@/components/admin/hiring/ReasonDialog";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { useBulkMove } from "@/hooks/useBulkMove";
import { useBulkSelection } from "@/hooks/useBulkSelection";
import { plural } from "@/lib/text";
import type { ShortlistBarProps } from "@/types/screening";

/** Shortlists or waitlists everyone ticked. Only people still in New have a box, and nobody is rejected in a group. */
export function ShortlistBar({ people }: ShortlistBarProps) {
  const { ids, total, setAll } = useBulkSelection("shortlist");
  const { ask, dialog } = useBulkMove({ people, action: sortNewAction, onDone: () => setAll(false) });
  if (total === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-card px-4 py-3 shadow-soft ring-1 ring-line" role="region" aria-label="Bulk actions">
      <label className="inline-flex items-center gap-2 text-sm text-ink-700">
        <Checkbox checked={ids.length > 0 && ids.length === total} onChange={(event) => setAll(event.target.checked)} />
        {ids.length ? `${plural(ids.length, "candidate")} selected` : "Select everyone new on this page"}
      </label>
      {ids.length ? (
        <>
          <Button size="sm" onClick={() => ask(ids, "shortlisted")}>
            <BookmarkCheck aria-hidden="true" /> Shortlist
          </Button>
          <Button size="sm" variant="secondary" onClick={() => ask(ids, "waitlist")}>
            <Hourglass aria-hidden="true" /> Waitlist
          </Button>
          <CompareButton people={people.filter((person) => ids.includes(person.id))} />
          <Button size="sm" variant="ghost" onClick={() => setAll(false)} className="ml-auto">
            <X aria-hidden="true" /> Clear
          </Button>
        </>
      ) : null}
      <ReasonDialog {...dialog} />
    </div>
  );
}
