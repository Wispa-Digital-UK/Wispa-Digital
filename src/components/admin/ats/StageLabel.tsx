"use client";

import { StageChip } from "@/components/admin/ats/StageChip";
import { useApplicantStage } from "@/hooks/useApplicantStage";

/** The applicant's stage as it is right now, a move being saved included. As wide as the longest one, so nothing beside it moves. */
export function StageLabel() {
  return (
    <span className="inline-flex min-w-28">
      <StageChip status={useApplicantStage().status} />
    </span>
  );
}
