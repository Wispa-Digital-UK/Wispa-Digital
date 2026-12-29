"use client";

import { useEffect, useState } from "react";
import { previewScoringAction } from "@/app/admin/(shell)/hiring/jobs/[id]/scoring/actions";
import { MatchNotice } from "@/components/admin/screening/MatchNotice";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { namesList } from "@/lib/interviews";
import { mustHaves, previewText } from "@/lib/scoring-setup";
import { plural } from "@/lib/text";
import type { ActionResult } from "@/types/actions";
import type { ApproveScoringDialogProps, ScoringPreview } from "@/types/scoring";

const NO_PREVIEW: ActionResult<never> = { ok: false, message: "Check your connection and try again." };

/** Asks before a setup is put in use, after showing what it would suggest for the CVs already here. */
export function ApproveScoringDialog({ jobId, setup, pending, onCancel, onApprove }: ApproveScoringDialogProps) {
  const [result, setResult] = useState<ActionResult<ScoringPreview> | null>(null);
  useEffect(() => {
    let open = true;
    void previewScoringAction(jobId, setup)
      .catch(() => NO_PREVIEW)
      .then((answer) => open && setResult(answer));
    return () => {
      open = false;
    };
  }, [jobId, setup]);

  const musts = mustHaves(setup);
  const preview = result?.ok ? result.data : undefined;
  const everyone = preview !== undefined && preview.checked > 0 && preview.counts.reject === preview.checked;
  const looked = preview ? preview.checked + preview.unread : 0;

  return (
    <Modal
      open
      onClose={onCancel}
      size="sm"
      title="Approve scoring?"
      footer={
        <>
          <Button size="sm" variant="secondary" disabled={pending} onClick={onCancel}>
            Cancel
          </Button>
          <Button size="sm" disabled={pending || result === null} onClick={onApprove}>
            {pending ? "Approving…" : everyone ? "Approve anyway" : "Approve scoring"}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 text-sm leading-6 text-ink-600">
        <div role="status" className="grid gap-2 rounded-xl bg-ink-950/[0.03] px-4 py-3">
          <p className="text-xs font-medium text-ink-500">What this setup would suggest</p>
          {result === null ? (
            <p className="animate-pulse">Reading the CVs…</p>
          ) : !result.ok ? (
            <p>The preview couldn’t be made. {result.message}</p>
          ) : preview?.checked ? (
            <p className="font-medium text-ink-950">{previewText(preview)}</p>
          ) : (
            <p>No CVs to try it on yet.</p>
          )}
          {preview?.unread ? <p className="text-xs">{plural(preview.unread, "person", "people")} not counted: no CV, or the file couldn’t be opened.</p> : null}
          {preview && preview.total > looked ? <p className="text-xs">From the newest {looked} of {preview.total} CVs.</p> : null}
        </div>
        {everyone ? <MatchNotice tone="warning">Everyone would be suggested for Reject. Check the must-haves and where Hold starts before you approve.</MatchNotice> : null}
        <p>
          {musts.length
            ? `Must-haves: ${namesList(musts)}. A CV without ${musts.length === 1 ? "it" : "one of these"} is suggested for Reject.`
            : "No skill is ticked as a must-have. A missing skill lowers the score, but doesn’t suggest Reject by itself."}
        </p>
        <p>This job’s CVs are scored again with this setup, and new ones as they come in. Earlier scores stay in each person’s history. Nobody is moved, and no email is sent.</p>
      </div>
    </Modal>
  );
}
