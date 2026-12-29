"use client";

import { CalendarPlus } from "lucide-react";
import { LinkButton } from "@/components/ui/LinkButton";
import { useApplicantStage } from "@/hooks/useApplicantStage";
import { CLOSED_STAGES, goesAgainst } from "@/lib/decisions";
import { scheduleInterviewHref } from "@/lib/hiring-links";
import { buttonClasses } from "@/lib/ui-classes";
import type { ScheduleLinkProps } from "@/types/admin";

/**
 * Opens the interview form. The main button once an interview is what they are waiting for. It keeps its place when it
 * can't be used, so a change of stage doesn't move the page under the mouse.
 */
export function ScheduleLink({ applicationId, booked }: ScheduleLinkProps) {
  const { status, suggestion } = useApplicantStage();
  // Booking would move them past the suggestion without a reason: shortlist them first.
  const why = CLOSED_STAGES.includes(status) ? "They are out. Move them back first." : goesAgainst(suggestion, status, "interviewing") ? "Shortlist them first." : null;
  if (why) {
    return (
      <span role="link" aria-disabled="true" title={why} className={buttonClasses("secondary", "sm", "min-w-40 cursor-not-allowed opacity-50")}>
        <CalendarPlus aria-hidden="true" /> Schedule interview <span className="sr-only">({why})</span>
      </span>
    );
  }
  const next = status === "shortlisted" || (status === "interviewing" && !booked);
  return (
    <LinkButton href={scheduleInterviewHref(applicationId)} size="sm" variant={next ? "primary" : "secondary"} className="min-w-40">
      <CalendarPlus aria-hidden="true" /> Schedule interview
    </LinkButton>
  );
}
