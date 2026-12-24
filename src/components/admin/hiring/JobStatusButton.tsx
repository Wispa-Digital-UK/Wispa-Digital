"use client";

import { setJobStatusAction } from "@/app/admin/(shell)/hiring/jobs/actions";
import { jobChangeIcons } from "@/components/admin/hiring/job-change-icons";
import { Button } from "@/components/ui/Button";
import { jobStatusChanges } from "@/config/hiring";
import { useRowAction } from "@/hooks/useRowAction";
import type { JobStatusButtonProps } from "@/types/hiring";

/** Publish, pause or reopen a job from its page. Putting a job on the site is the main action, so it stands out. */
export function JobStatusButton({ job, change }: JobStatusButtonProps) {
  const { run, pending } = useRowAction(() => setJobStatusAction(job.id, change));
  const Icon = jobChangeIcons[change];
  const label = change === "reopen" && job.status === "paused" ? "Resume" : jobStatusChanges[change].label;
  return (
    <Button variant={jobStatusChanges[change].to === "open" ? "primary" : "secondary"} onClick={run} disabled={pending} aria-busy={pending}>
      <Icon aria-hidden="true" />
      {pending ? `${label}…` : label}
    </Button>
  );
}
