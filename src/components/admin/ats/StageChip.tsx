"use client";

import { atsStages } from "@/config/ats";
import { cn } from "@/lib/utils";
import type { StageChipProps } from "@/types/admin";

/** A hiring stage as a small pill: its colour dot and name. */
export function StageChip({ status, className }: StageChipProps) {
  const stage = atsStages[status];
  return (
    <span className={cn("inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium ring-1 ring-inset", stage.chip, className)}>
      <span className={cn("size-1.5 rounded-full", stage.dot)} aria-hidden="true" />
      {stage.label}
    </span>
  );
}
