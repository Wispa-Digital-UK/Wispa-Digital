"use client";

import { useEffect } from "react";
import { BulkCheckbox } from "@/components/admin/hiring/BulkCheckbox";
import { useApplicantStage } from "@/hooks/useApplicantStage";
import { BULK_CHANGED } from "@/hooks/useBulkSelection";
import type { ShortlistBoxProps } from "@/types/screening";

/** Picks someone for the bulk shortlist while they are in New. */
export function ShortlistBox({ applicationId, name }: ShortlistBoxProps) {
  const { status } = useApplicantStage();
  useEffect(() => {
    document.dispatchEvent(new Event(BULK_CHANGED));
  }, [status]);
  return <BulkCheckbox key={status} group="shortlist" id={applicationId} label={name} disabled={status !== "new"} />;
}
