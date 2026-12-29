import { CheckCircle2, Send, Trash2, UserX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { retryCandidateEmailAction } from "@/app/admin/(shell)/hiring/applicants/actions";
import {
  completeInterviewAction,
  deleteInterviewAction,
  markNoShowAction,
  resendInterviewEmailAction,
  setInterviewConfirmationAction,
  setInterviewNotesAction,
} from "@/app/admin/(shell)/hiring/interviews/actions";
import { AdminForm } from "@/components/admin/AdminForm";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { EmailHistory } from "@/components/admin/email/EmailHistory";
import { TextareaField } from "@/components/admin/fields";
import { CancelInterviewDialog } from "@/components/admin/hiring/CancelInterviewDialog";
import { DocumentList } from "@/components/admin/hiring/DocumentList";
import { FeedbackForm } from "@/components/admin/hiring/FeedbackForm";
import { FeedbackList } from "@/components/admin/hiring/FeedbackList";
import { InterviewPlaceIcon } from "@/components/admin/hiring/InterviewPlaceIcon";
import { InterviewStatusBadges } from "@/components/admin/hiring/InterviewStatusBadges";
import { RescheduleDialog } from "@/components/admin/hiring/RescheduleDialog";
import { WhatsAppButton } from "@/components/admin/hiring/WhatsAppButton";
import { ActionButton } from "@/components/admin/row-actions";
import { SectionTabs } from "@/components/admin/shell/SectionTabs";
import { Badge } from "@/components/ui/Badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { confirmationStatuses, interviewTypes, meetingProviders } from "@/config/hiring";
import { DEFAULT_TIME_ZONE } from "@/config/time";
import { CLOSED_STAGES } from "@/lib/decisions";
import { formatInZone, todayIn, zoneLabel } from "@/lib/dates";
import { canSendEmail } from "@/lib/email";
import { applicantHref, hiringPaths, interviewsHref } from "@/lib/hiring-links";
import { durationLabel, hasStarted, interviewTemplateValues, isComingUp, isVideo, minutesBetween, placeText } from "@/lib/interviews";
import { can } from "@/lib/permissions";
import { requireAdmin } from "@/lib/session";
import { idSchema } from "@/lib/validations/common";
import { whatsappCountryFor, whatsappMessage, whatsappValues } from "@/lib/whatsapp";
import { calBooksInterviews } from "@/services/cal-interviews";
import { listApplicantDocuments } from "@/services/hr-documents";
import { getInterview, getInterviewResponseLink, listInterviewEmails, listInterviewFeedback } from "@/services/interviews";
import { getBillingSender } from "@/services/site-settings";
import { CONFIRMATION_STATUSES } from "@/types/models/hiring";

export const metadata: Metadata = { title: "Interview" };

/**
 * One interview: when and where (in its own zone, and London's), who interviews, the candidate's answer, the team's
 * notes, the candidate's files and everyone's feedback. Interviewers without Interviews access see it too, and
 * leave their own feedback here.
 */
export default async function InterviewPage({ params }: PageProps<"/admin/hiring/interviews/[id]">) {
  const actor = await requireAdmin();
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const interview = await getInterview(actor, id);
  if (!interview) notFound();

  const everyone = can(actor, "interviews:view");
  const canEdit = can(actor, "interviews:edit");
  const upcoming = interview.status === "scheduled" || interview.status === "rescheduled";
  // Once it is over there is nothing left to invite them to or confirm.
  const comingUp = isComingUp(interview, new Date());
  const offerWhatsApp = canEdit && comingUp && Boolean(interview.candidatePhone);
  const [feedback, emails, documents, respondLink, sender] = await Promise.all([
    listInterviewFeedback(actor, id),
    everyone ? listInterviewEmails(actor, id) : Promise.resolve([]),
    listApplicantDocuments(actor, interview.applicationId),
    offerWhatsApp ? getInterviewResponseLink(actor, id) : Promise.resolve(null),
    offerWhatsApp ? getBillingSender() : Promise.resolve(null),
  ]);

  const emailReady = canSendEmail();
  const mine = interview.participants.some((person) => person.id === actor.userId);
  const started = hasStarted(interview.startsAt, new Date());
  const zone = interview.timeZone;
  const ownFeedback = feedback.find((entry) => entry.interviewerId === actor.userId) ?? null;
  const decided = interview.applicationStatus === "selected" || CLOSED_STAGES.includes(interview.applicationStatus);
  const held = interview.status !== "cancelled" && interview.status !== "no_show";
  const canGiveFeedback = mine && started && held && !(ownFeedback && decided);

  return (
    <>
      <SectionTabs section="hiring" current={hiringPaths.interviews} />
      <AdminPageHeader
        title={`${interview.title} with ${interview.candidateName}`}
        back={{ href: interviewsHref(), label: everyone ? "Interviews" : "My interviews" }}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <InterviewStatusBadges interview={interview} />
            <span>
              Round {interview.round} · {interviewTypes[interview.type]} · {interview.jobTitle}
            </span>
          </span>
        }
        actions={
          canEdit ? (
            <div className="flex flex-wrap items-center gap-2">
              {upcoming ? <RescheduleDialog interview={interview} emailReady={emailReady} calBooks={calBooksInterviews()} today={todayIn(DEFAULT_TIME_ZONE)} /> : null}
              {upcoming && started ? (
                <ActionButton action={completeInterviewAction.bind(null, id)} variant="primary">
                  <CheckCircle2 aria-hidden="true" /> Mark as done
                </ActionButton>
              ) : null}
              {started && held && !feedback.length ? (
                <ActionButton
                  action={markNoShowAction.bind(null, id)}
                  confirm={{ title: "They didn’t turn up?", body: "The interview is marked as a no show and nobody is asked for feedback. You can book the round again. Nothing is emailed." }}
                >
                  <UserX aria-hidden="true" /> No show
                </ActionButton>
              ) : null}
              {comingUp && emailReady ? (
                <ActionButton action={resendInterviewEmailAction.bind(null, id)}>
                  <Send aria-hidden="true" /> {interview.emailSentAt ? "Send invitation again" : "Send invitation"}
                </ActionButton>
              ) : null}
              {offerWhatsApp && interview.candidatePhone && sender ? (
                <WhatsAppButton
                  applicationId={interview.applicationId}
                  name={interview.candidateName}
                  phone={interview.candidatePhone}
                  country={whatsappCountryFor(interview.jobLocation)}
                  message={whatsappMessage(
                    "interview",
                    {
                      ...whatsappValues({ name: interview.candidateName, jobTitle: interview.jobTitle }, sender.name, actor.name),
                      ...interviewTemplateValues(
                        { ...interview, instructions: interview.candidateInstructions },
                        interview.participants.map((person) => person.name),
                      ),
                    },
                    respondLink,
                  )}
                />
              ) : null}
              {upcoming ? <CancelInterviewDialog interviewId={id} candidateName={interview.candidateName} emailReady={emailReady} calBooked={interview.calBooked} /> : null}
            </div>
          ) : null
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid min-w-0 content-start gap-5">
          <Card>
            <CardHeader title="Details" />
            <CardBody>
              <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[140px_minmax(0,1fr)]">
                <dt className="text-ink-500">When</dt>
                <dd className="text-ink-900">
                  <span className="block font-medium">{formatInZone(interview.startsAt, "weekdayLongDate", zone)}</span>
                  {formatInZone(interview.startsAt, "time", zone)} to {formatInZone(interview.endsAt, "time", zone)} ({zoneLabel(interview.startsAt, zone)}) ·{" "}
                  {durationLabel(minutesBetween(interview.startsAt, interview.endsAt))}
                  {zone !== DEFAULT_TIME_ZONE ? (
                    <span className="block text-ink-500">
                      {formatInZone(interview.startsAt, "time", DEFAULT_TIME_ZONE)} in London ({zoneLabel(interview.startsAt, DEFAULT_TIME_ZONE)})
                    </span>
                  ) : null}
                </dd>
                <dt className="text-ink-500">Where</dt>
                <dd className="min-w-0 text-ink-900">
                  <span className="inline-flex items-center gap-1.5 font-medium [&_svg]:size-4">
                    <InterviewPlaceIcon provider={interview.provider} />
                    {meetingProviders[interview.provider].label}
                  </span>
                  {!isVideo(interview.provider) ? (
                    <span className="block whitespace-pre-line">{placeText(interview)}</span>
                  ) : interview.meetingUrl ? (
                    <a href={interview.meetingUrl} target="_blank" rel="noopener noreferrer" className="block break-all text-accent-700 hover:underline">
                      {interview.meetingUrl}
                    </a>
                  ) : null}
                </dd>
                <dt className="text-ink-500">Candidate</dt>
                <dd className="text-ink-900">
                  {can(actor, "applicants:view") ? (
                    <Link href={applicantHref(interview.applicationId)} className="font-medium text-accent-700 hover:underline">
                      {interview.candidateName}
                    </Link>
                  ) : (
                    <span className="font-medium">{interview.candidateName}</span>
                  )}{" "}
                  <span className="text-ink-500">· {interview.candidateEmail}</span>
                </dd>
                <dt className="text-ink-500">Interviewers</dt>
                <dd>
                  <ul className="flex flex-wrap gap-1.5">
                    {interview.participants.map((person) => (
                      <li key={person.id}>
                        <Badge tone={person.submitted ? "success" : "neutral"}>
                          {person.name}
                          {person.id === actor.userId ? " (you)" : ""}
                          {person.submitted ? " · feedback in" : ""}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                </dd>
                {interview.candidateInstructions ? (
                  <>
                    <dt className="text-ink-500">Notes for the candidate</dt>
                    <dd className="whitespace-pre-line text-ink-800">{interview.candidateInstructions}</dd>
                  </>
                ) : null}
                {interview.roundReason ? (
                  <>
                    <dt className="text-ink-500">Booked anyway</dt>
                    <dd className="whitespace-pre-line text-ink-800">{interview.roundReason}</dd>
                  </>
                ) : null}
                {interview.status === "cancelled" ? (
                  <>
                    <dt className="text-ink-500">Cancelled</dt>
                    <dd className="text-ink-800">{interview.cancelReason ?? "No reason given."}</dd>
                  </>
                ) : null}
              </dl>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Feedback"
              description={everyone ? `${interview.feedbackCount} of ${interview.participants.length} interviewers` : "Only you and HR see your feedback."}
            />
            <CardBody className="grid gap-6">
              {canGiveFeedback ? (
                <div className="rounded-xl bg-ink-950/[0.02] p-4 ring-1 ring-line ring-inset">
                  <h3 className="mb-3 text-sm font-semibold text-ink-950">{ownFeedback ? "Your feedback" : "Leave your feedback"}</h3>
                  <FeedbackForm interviewId={id} feedback={ownFeedback} />
                </div>
              ) : mine && !started && held ? (
                <p className="text-sm text-ink-500">Your feedback form opens once the interview starts.</p>
              ) : null}
              {everyone || !canGiveFeedback ? <FeedbackList feedback={feedback} empty="No feedback yet." /> : null}
            </CardBody>
          </Card>

          {everyone ? (
            <Card>
              <CardHeader title="Emails to the candidate" />
              <CardBody>
                <EmailHistory
                  emails={emails}
                  retry={can(actor, "applicants:edit") ? retryCandidateEmailAction : undefined}
                  empty={emailReady ? "Nothing sent about this interview yet." : "Email isn’t set up yet, so nothing is sent from the admin."}
                />
              </CardBody>
            </Card>
          ) : null}
        </div>

        <aside className="grid content-start gap-5">
          <Card>
            <CardHeader title="Candidate’s answer" />
            <CardBody className="grid gap-3">
              <Badge tone={confirmationStatuses[interview.confirmation].tone} className="justify-self-start">
                {confirmationStatuses[interview.confirmation].label}
              </Badge>
              {canEdit && comingUp ? (
                <div className="flex flex-wrap gap-1.5">
                  {CONFIRMATION_STATUSES.filter((status) => status !== interview.confirmation).map((status) => (
                    <ActionButton key={status} action={setInterviewConfirmationAction.bind(null, id, status)} variant="ghost">
                      Mark {confirmationStatuses[status].label.toLowerCase()}
                    </ActionButton>
                  ))}
                </div>
              ) : null}
              {comingUp ? <p className="text-xs text-ink-500">They answer from the link in their invitation; mark it here if they replied another way.</p> : null}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Internal notes" description="Never shown to the candidate." />
            <CardBody>
              {canEdit ? (
                <AdminForm action={setInterviewNotesAction.bind(null, id)} layout="inline" submitLabel="Save notes">
                  <TextareaField name="notes" label="Notes" defaultValue={interview.internalNotes} rows={5} maxLength={4000} />
                </AdminForm>
              ) : (
                <p className="text-sm whitespace-pre-line text-ink-700">{interview.internalNotes ?? "No notes."}</p>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Candidate’s files" />
            <CardBody>
              <DocumentList documents={documents} empty="No files you can open for this candidate." />
            </CardBody>
          </Card>

          {can(actor, "interviews:delete") ? (
            <Card>
              <CardBody className="flex items-center justify-between gap-4">
                <p className="text-xs text-ink-500">Delete only a mistake. A real interview that won’t happen is cancelled instead.</p>
                <ActionButton
                  action={deleteInterviewAction.bind(null, id)}
                  variant="ghost"
                  redirectTo={applicantHref(interview.applicationId)}
                  className="text-danger-600/80 hover:bg-danger-50 hover:text-danger-600"
                  confirm={{ title: "Delete this interview?", body: `The interview and its feedback are permanently deleted.${interview.calBooked && upcoming ? " Its Cal.com booking is cancelled, and Cal.com emails the candidate." : ""}` }}
                >
                  <Trash2 aria-hidden="true" /> Delete
                </ActionButton>
              </CardBody>
            </Card>
          ) : null}
        </aside>
      </div>
    </>
  );
}
