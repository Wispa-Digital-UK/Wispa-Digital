"use client";

import { deleteJobAction } from "@/app/admin/(shell)/hiring/jobs/actions";
import { DeleteConfirmationDialog } from "@/components/admin/data-table/DeleteConfirmationDialog";
import { useRowAction } from "@/hooks/useRowAction";
import type { JobDialogProps } from "@/types/hiring";

/** Asks before deleting a job nobody applied to. The server refuses one with applicants. */
export function DeleteJobDialog({ job, open, onClose }: JobDialogProps) {
  const { run, pending, error, clearError } = useRowAction(() => deleteJobAction(job.id), { onSuccess: onClose });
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
      title="Delete this job?"
      confirmLabel="Delete job"
      body={
        <p>
          <strong>{job.title}</strong> will be removed for good. To keep it for later, close it instead.
        </p>
      }
    />
  );
}
