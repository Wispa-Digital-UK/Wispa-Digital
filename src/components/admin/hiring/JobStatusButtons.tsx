"use client";

import { useState } from "react";
import { CloseJobDialog } from "@/components/admin/hiring/CloseJobDialog";
import { jobChangeIcons } from "@/components/admin/hiring/job-change-icons";
import { JobStatusButton } from "@/components/admin/hiring/JobStatusButton";
import { Button } from "@/components/ui/Button";
import { jobStatusChangesFor } from "@/lib/hiring";
import type { JobStatusButtonsProps } from "@/types/hiring";

const CloseIcon = jobChangeIcons.close;

/** The status changes a job can take now, as buttons on its page. Closing asks first. */
export function JobStatusButtons({ job }: JobStatusButtonsProps) {
  const [closing, setClosing] = useState(false);
  return (
    <>
      {jobStatusChangesFor(job.status).map((change) =>
        change === "close" ? (
          <Button key={change} variant="secondary" onClick={() => setClosing(true)}>
            <CloseIcon aria-hidden="true" /> Close
          </Button>
        ) : (
          <JobStatusButton key={change} job={job} change={change} />
        ),
      )}
      <CloseJobDialog job={job} open={closing} onClose={() => setClosing(false)} />
    </>
  );
}
