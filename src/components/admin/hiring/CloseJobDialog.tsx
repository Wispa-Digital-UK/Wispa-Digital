"use client";

import { setJobStatusAction } from "@/app/admin/(shell)/hiring/jobs/actions";
import { DeleteConfirmationDialog } from "@/components/admin/data-table/DeleteConfirmationDialog";
import { useRowAction } from "@/hooks/useRowAction";
import { plural } from "@/lib/text";
import type { JobDialogProps } from "@/types/hiring";

/** Asks before closing a job: it leaves the Careers page and takes no more applications, but every applicant stays. */
export function CloseJobDialog({ job, open, onClose }: JobDialogProps) {
  const { run, pending, error, clearError } = useRowAction(() => setJobStatusAction(job.id, "close"), { onSuccess: onClose });
  const close = () => {
    clearError();
    onClose();
  };
  return (
    <DeleteConfirmationDialog
      open={open}
      onClose={close}
      onConfirm={run}
      pending={pending}
      error={error}
      title="Close this job?"
      confirmLabel="Close job"
      body={
        <>
          <p>
            <strong>{job.title}</strong> comes off the Careers page and stops taking applications.
          </p>
          <p className="mt-2 text-ink-500">
            {job.applicationCount
              ? `Its ${plural(job.applicationCount, "applicant")} and their notes, ratings and history are kept.`
              : "Nobody has applied yet."}{" "}
            You can reopen it later.
          </p>
        </>
      }
    />
  );
}
