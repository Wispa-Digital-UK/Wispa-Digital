"use client";

import { StageChip } from "@/components/admin/ats/StageChip";
import { useApplicantStage } from "@/hooks/useApplicantStage";

/** The applicant's stage as it is right now, a move being saved included. */
export function StageLabel() {
  return <StageChip status={useApplicantStage().status} />;
}
