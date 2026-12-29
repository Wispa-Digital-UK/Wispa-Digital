import { CheckCircle2, Send } from "lucide-react";
import { approveJobAction, askJobApprovalAction } from "@/app/admin/(shell)/hiring/jobs/actions";
import { ActionButton } from "@/components/admin/row-actions";
import { LocalTime } from "@/components/ui/LocalTime";
import type { JobApprovalBarProps } from "@/types/offers";

/** Where a draft's approval is, and the next thing to do about it. Shown only while approval is switched on in Settings. */
export function JobApprovalBar({ jobId, team }: JobApprovalBarProps) {
  const approved = team.approvedAt !== null;
  return (
    <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl bg-card p-4 text-sm shadow-soft ring-1 ring-line">
      <p className="min-w-0 flex-1 basis-60 text-ink-700">
        {approved ? (
          <>
            <strong className="text-ink-950">Approved</strong> by {team.approvedByName ?? "a former team member"} <LocalTime value={team.approvedAt as Date} format="relative" />. You can publish it. Changing the job needs a new approval.
          </>
        ) : team.askedAt ? (
          <>
            <strong className="text-ink-950">Waiting for approval</strong> from {team.managerName ?? "an admin"}, asked <LocalTime value={team.askedAt} format="relative" />.
          </>
        ) : team.managerName ? (
          <>
            <strong className="text-ink-950">Needs approval.</strong> {team.managerName} has to approve this job before it can be published.
          </>
        ) : (
          <>
            <strong className="text-ink-950">Needs approval.</strong> Pick a hiring manager below and save, then ask them to approve it.
          </>
        )}
      </p>
      {!approved && team.askedAt && team.canApprove ? (
        <ActionButton action={approveJobAction.bind(null, jobId)} variant="primary">
          <CheckCircle2 aria-hidden="true" /> Approve job
        </ActionButton>
      ) : null}
      {!approved && team.managerName ? (
        <ActionButton action={askJobApprovalAction.bind(null, jobId)}>
          <Send aria-hidden="true" /> {team.askedAt ? "Ask again" : "Ask for approval"}
        </ActionButton>
      ) : null}
    </div>
  );
}
