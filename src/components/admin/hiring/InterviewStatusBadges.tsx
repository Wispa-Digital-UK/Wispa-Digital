import { Badge } from "@/components/ui/Badge";
import { confirmationStatuses, interviewStatuses } from "@/config/hiring";
import type { InterviewStatusBadgesProps } from "@/types/hiring";

/** An interview's state, and for one still to come, whether the candidate has confirmed. */
export function InterviewStatusBadges({ status, confirmation }: InterviewStatusBadgesProps) {
  const upcoming = status === "scheduled" || status === "rescheduled";
  return (
    <span className="inline-flex flex-wrap gap-1.5">
      <Badge tone={interviewStatuses[status].tone} dot>
        {interviewStatuses[status].label}
      </Badge>
      {upcoming ? <Badge tone={confirmationStatuses[confirmation].tone}>{confirmationStatuses[confirmation].label}</Badge> : null}
    </span>
  );
}
