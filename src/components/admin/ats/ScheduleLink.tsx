"use client";

import { CalendarPlus } from "lucide-react";
import { LinkButton } from "@/components/ui/LinkButton";
import { useApplicantStage } from "@/hooks/useApplicantStage";
import { scheduleInterviewHref } from "@/lib/hiring-links";
import type { ScheduleLinkProps } from "@/types/admin";

/** Opens the interview form. The main button once an interview is what they are waiting for. */
export function ScheduleLink({ applicationId, booked }: ScheduleLinkProps) {
  const { status } = useApplicantStage();
  const next = status === "shortlisted" || (status === "interviewing" && !booked);
  return (
    <LinkButton href={scheduleInterviewHref(applicationId)} size="sm" variant={next ? "primary" : "secondary"}>
      <CalendarPlus aria-hidden="true" /> Schedule interview
    </LinkButton>
  );
}
