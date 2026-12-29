import { CheckCircle2 } from "lucide-react";
import { approveJobAction } from "@/app/admin/(shell)/hiring/jobs/actions";
import { ActionButton } from "@/components/admin/row-actions";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { LocalTime } from "@/components/ui/LocalTime";
import { plural } from "@/lib/text";
import type { JobsToApproveProps } from "@/types/offers";

/** Draft jobs waiting for their hiring manager's yes. */
export function JobsToApprove({ jobs }: JobsToApproveProps) {
  return (
    <Card>
      <CardHeader title="Jobs waiting for approval" description="Approving a job doesn’t publish it. HR does that next." />
      <CardBody>
        <ul className="grid gap-3">
          {jobs.map((job) => (
            <li key={job.id} className="flex flex-wrap items-center gap-4 rounded-xl p-4 ring-1 ring-line ring-inset">
              <div className="min-w-0 flex-1 basis-60">
                <p className="text-sm font-medium text-ink-950">{job.title}</p>
                <p className="mt-1 text-[13px] leading-5 text-ink-600">{job.summary}</p>
                <p className="mt-1 text-xs text-ink-500">
                  {plural(job.positions, "position")} · {job.managerName ?? "No hiring manager"} · asked <LocalTime value={job.askedAt} format="relative" />
                </p>
              </div>
              {job.canApprove ? (
                <ActionButton action={approveJobAction.bind(null, job.id)} variant="primary" ariaLabel={`Approve ${job.title}`}>
                  <CheckCircle2 aria-hidden="true" /> Approve
                </ActionButton>
              ) : null}
            </li>
          ))}
        </ul>
      </CardBody>
    </Card>
  );
}
