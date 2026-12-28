"use client";

import { useContext } from "react";
import { StageContext } from "@/components/admin/ats/stage-context";
import type { ApplicantStage } from "@/types/admin";

/** The stage of the applicant around this component, and how to move them. */
export function useApplicantStage(): ApplicantStage {
  const stage = useContext(StageContext);
  if (!stage) throw new Error("useApplicantStage needs an ApplicantStageProvider around it");
  return stage;
}
