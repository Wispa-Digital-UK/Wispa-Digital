import { CalendarPlus, MessageSquareText } from "lucide-react";
import { InterviewList } from "@/components/admin/hiring/InterviewList";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/LinkButton";
import { interviewHref, scheduleInterviewHref } from "@/lib/hiring-links";
import { interviewStep, isComingUp, lastHeld } from "@/lib/interviews";
import type { ApplicantInterviewsProps } from "@/types/hiring";

const notes = {
  feedback: "Interview finished: add feedback.",
  decide: "Interview finished, and the feedback is in. Decide, or book another round.",
  book: "In Interviewing, but nothing is booked yet.",
};

/** An applicant's interviews, and what they need next while they are in Interviewing. */
export function ApplicantInterviews({ applicationId, status, interviews, actorId, canSchedule }: ApplicantInterviewsProps) {
  const now = new Date();
  const upcoming = interviews.filter((interview) => isComingUp(interview, now)).length;
  const step = interviewStep(interviews, now);
  const waiting = status === "interviewing" && step !== "booked" ? step : null;
  const held = waiting === "feedback" ? lastHeld(interviews, now) : null;
  return (
    <Card>
      <CardHeader
        title="Interviews"
        description={upcoming ? `${upcoming} coming up` : waiting ? notes[waiting] : undefined}
        actions={
          held ? (
            <LinkButton href={interviewHref(held.id)} size="sm">
              <MessageSquareText aria-hidden="true" /> {held.participants.some((person) => person.id === actorId) ? "Add feedback" : "Open the interview"}
            </LinkButton>
          ) : waiting && canSchedule ? (
            <LinkButton href={scheduleInterviewHref(applicationId)} size="sm" variant={waiting === "book" ? "primary" : "secondary"}>
              <CalendarPlus aria-hidden="true" /> {waiting === "book" ? "Book the interview" : "Book another round"}
            </LinkButton>
          ) : null
        }
      />
      <CardBody>
        <InterviewList interviews={interviews} empty={status === "rejected" ? "No interviews." : "No interviews yet. Schedule one when they’re shortlisted."} />
      </CardBody>
    </Card>
  );
}
