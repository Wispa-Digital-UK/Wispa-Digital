import { Badge } from "@/components/ui/Badge";
import { confirmationStatuses, interviewStatuses } from "@/config/hiring";
import { interviewPhase } from "@/lib/interviews";
import type { InterviewStatusBadgesProps } from "@/types/hiring";

/** An interview's state: whether the candidate confirmed one still to come, and what is left to do after one that is over. */
export function InterviewStatusBadges({ interview }: InterviewStatusBadgesProps) {
  const { status, confirmation } = interview;
  const phase = interviewPhase(interview, new Date());
  return (
    <span className="inline-flex flex-wrap gap-1.5">
      {phase === "finished" ? (
        <Badge tone="warning">Finished: mark as done or add feedback</Badge>
      ) : (
        <Badge tone={interviewStatuses[status].tone} dot>
          {phase === "running" ? "Happening now" : interviewStatuses[status].label}
        </Badge>
      )}
      {phase === "upcoming" ? <Badge tone={confirmationStatuses[confirmation].tone}>{confirmationStatuses[confirmation].label}</Badge> : null}
    </span>
  );
}
