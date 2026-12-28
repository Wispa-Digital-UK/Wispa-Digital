"use client";

import { useApplicantStage } from "@/hooks/useApplicantStage";
import type { StageOnlyProps } from "@/types/admin";

/** Hides what doesn't apply in some stages, following a move at once. */
export function StageOnly({ except, children }: StageOnlyProps) {
  return except.includes(useApplicantStage().status) ? null : children;
}
