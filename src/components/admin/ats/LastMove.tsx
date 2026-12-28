"use client";

import { StageChip } from "@/components/admin/ats/StageChip";
import { LocalTime } from "@/components/ui/LocalTime";
import { useApplicantStage } from "@/hooks/useApplicantStage";
import type { LastMoveProps } from "@/types/admin";

/** Who moved an applicant last, and when. Left out while a newer move is on its way. */
export function LastMove({ application }: LastMoveProps) {
  const { status } = useApplicantStage();
  if (!application.statusChangedAt || status !== application.status) return null;
  return (
    <p className="text-xs text-ink-500">
      Moved to <StageChip status={status} className="mx-0.5 h-5 px-2 text-[11px]" /> <LocalTime value={application.statusChangedAt} />
      {application.statusChangedByName ? ` by ${application.statusChangedByName}` : ""}
    </p>
  );
}
