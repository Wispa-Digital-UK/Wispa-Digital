"use client";

import { BookmarkCheck, X } from "lucide-react";
import { useState } from "react";
import { shortlistAction } from "@/app/admin/(shell)/hiring/filtered/actions";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Modal } from "@/components/ui/Modal";
import { useBulkSelection } from "@/hooks/useBulkSelection";
import { useRowAction } from "@/hooks/useRowAction";
import { plural } from "@/lib/text";

/** Shortlists everyone ticked, after asking. Only people still in New have a box. */
export function ShortlistBar() {
  const { ids, total, setAll } = useBulkSelection("shortlist");
  const [asking, setAsking] = useState(false);
  const { run, pending, error } = useRowAction(() => shortlistAction(ids), {
    onSuccess: () => {
      setAsking(false);
      setAll(false);
    },
  });
  if (total === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-card px-4 py-3 shadow-soft ring-1 ring-line" role="region" aria-label="Bulk shortlist">
      <label className="inline-flex items-center gap-2 text-sm text-ink-700">
        <Checkbox checked={ids.length > 0 && ids.length === total} onChange={(event) => setAll(event.target.checked)} />
        {ids.length ? `${plural(ids.length, "candidate")} selected` : "Select everyone new on this page"}
      </label>
      {ids.length ? (
        <>
          <Button size="sm" onClick={() => setAsking(true)}>
            <BookmarkCheck aria-hidden="true" /> Shortlist
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setAll(false)} className="ml-auto">
            <X aria-hidden="true" /> Clear
          </Button>
        </>
      ) : null}
      <Modal
        open={asking}
        onClose={() => setAsking(false)}
        size="sm"
        title={`Shortlist ${plural(ids.length, "candidate")}?`}
        footer={
          <>
            <Button size="sm" variant="secondary" onClick={() => setAsking(false)} disabled={pending}>
              Cancel
            </Button>
            <Button size="sm" onClick={run} disabled={pending}>
              {pending ? "Shortlisting…" : "Shortlist"}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-6 text-ink-600">They move from New to Shortlisted, ready for an interview. No email is sent.</p>
        {error ? (
          <p className="mt-3 text-sm text-danger-600" role="alert">
            {error}
          </p>
        ) : null}
      </Modal>
    </div>
  );
}
