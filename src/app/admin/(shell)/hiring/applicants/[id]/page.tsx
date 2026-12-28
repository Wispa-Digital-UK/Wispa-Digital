import { CalendarPlus, ExternalLink, Mail, Phone } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { addApplicationNoteAction, deleteApplicationAction, deleteApplicationNoteAction, reopenApplicantAction, retryCandidateEmailAction } from "@/app/admin/(shell)/hiring/applicants/actions";
import { ActivityTimeline } from "@/components/admin/activity/ActivityTimeline";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ApplicantStageProvider } from "@/components/admin/ats/ApplicantStageProvider";
import { RatingStars } from "@/components/admin/ats/RatingStars";
import { ScheduleLink } from "@/components/admin/ats/ScheduleLink";
import { ScreeningAnswers } from "@/components/admin/ats/ScreeningAnswers";
import { StageChip } from "@/components/admin/ats/StageChip";
import { StageLabel } from "@/components/admin/ats/StageLabel";
import { StageOnly } from "@/components/admin/ats/StageOnly";
import { StagePicker } from "@/components/admin/ats/StagePicker";
import { EmailHistory } from "@/components/admin/email/EmailHistory";
import { CandidateEmailDialog } from "@/components/admin/hiring/CandidateEmailDialog";
import { CvDownloadButton } from "@/components/admin/hiring/CvDownloadButton";
import { DepartmentChip } from "@/components/admin/hiring/DepartmentChip";
import { DocumentList } from "@/components/admin/hiring/DocumentList";
import { FeedbackList } from "@/components/admin/hiring/FeedbackList";
import { HiringProgressSelect } from "@/components/admin/hiring/HiringProgressSelect";
import { InterviewList } from "@/components/admin/hiring/InterviewList";
import { RejectDialog } from "@/components/admin/hiring/RejectDialog";
import { RejectionReasonDialog } from "@/components/admin/hiring/RejectionReasonDialog";
import { SourceSelect } from "@/components/admin/hiring/SourceSelect";
import { WhatsAppButton } from "@/components/admin/hiring/WhatsAppButton";
import { NoteForm } from "@/components/admin/notes/NoteForm";
import { NoteList } from "@/components/admin/notes/NoteList";
import { ActionButton } from "@/components/admin/row-actions";
import { CvMatchPanel } from "@/components/admin/screening/CvMatchPanel";
import { SectionTabs } from "@/components/admin/shell/SectionTabs";
import { Badge } from "@/components/ui/Badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/LinkButton";
import { LocalTime } from "@/components/ui/LocalTime";
import { atsStages } from "@/config/ats";
import { applicationSources } from "@/config/hiring";
import { canSendEmail } from "@/lib/email";
import { applicantsHref, hiringPaths, scheduleInterviewHref } from "@/lib/hiring-links";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { externalHref } from "@/lib/url";
import { whatsappCountryFor, whatsappMessage, whatsappValues } from "@/lib/whatsapp";
import { idSchema } from "@/lib/validations/common";
import { getApplicantHistory, getApplication, listApplicationNotes } from "@/services/applicants";
import { listApplicantEmails } from "@/services/candidate-emails";
import { getCvMatch } from "@/services/cv-match";
import { listApplicantDocuments } from "@/services/hr-documents";
import { listApplicantFeedback, listApplicantInterviews } from "@/services/interviews";
import { getBillingSender } from "@/services/site-settings";

export const metadata: Metadata = { title: "Applicant" };

/**
 * One candidate, everything in one place: the CV match and the decision first, then interviews and feedback, files,
 * emails, notes and history.
 */
export default async function ApplicantProfilePage({ params }: PageProps<"/admin/hiring/applicants/[id]">) {
  const actor = await requirePermission("applicants:view");
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const canSeeFeedback = can(actor, "interviews:view");
  const [application, notes, history, emails, interviews, feedback, documents, sender, match] = await Promise.all([
    getApplication(actor, id),
    listApplicationNotes(actor, id),
    getApplicantHistory(actor, id),
    listApplicantEmails(actor, id),
    listApplicantInterviews(actor, id),
    canSeeFeedback ? listApplicantFeedback(actor, id) : Promise.resolve([]),
    listApplicantDocuments(actor, id),
    getBillingSender(),
    getCvMatch(actor, id),
  ]);
  if (!application) notFound();

  const canEdit = can(actor, "applicants:edit");
  const canDecide = can(actor, "applicants:decide");
  const emailReady = canSendEmail();
  const status = application.status;
  const upcoming = interviews.filter((interview) => interview.status === "scheduled" || interview.status === "rescheduled").length;
  const emailProps = { applicationId: id, name: application.name, email: application.email, jobTitle: application.jobTitle, emailReady };
  const canSchedule = can(actor, "interviews:create");
  // Moved to Interviewing with nothing booked: ask for a time over WhatsApp first, else just say hello.
  const waitingForInterview = status === "interviewing" && upcoming === 0;
  const whatsapp = application.phone ? (
    <WhatsAppButton
      applicationId={id}
      name={application.name}
      phone={application.phone}
      country={whatsappCountryFor(application.jobLocation)}
      message={whatsappMessage(waitingForInterview ? "awaiting" : "general", whatsappValues(application, sender.name, actor.name))}
    />
  ) : null;

  const interviewsCard = (
    <Card>
      <CardHeader
        title="Interviews"
        description={upcoming ? `${upcoming} coming up` : waitingForInterview ? "In Interviewing, but nothing is booked yet." : undefined}
        actions={
          waitingForInterview && canSchedule ? (
            <LinkButton href={scheduleInterviewHref(id)} size="sm">
              <CalendarPlus aria-hidden="true" /> Book the interview
            </LinkButton>
          ) : null
        }
      />
      <CardBody>
        <InterviewList interviews={interviews} empty={status === "rejected" ? "No interviews." : "No interviews yet. Schedule one when they’re shortlisted."} />
      </CardBody>
    </Card>
  );
  const feedbackCard = canSeeFeedback ? (
    <Card>
      <CardHeader title="Interview feedback" description={feedback.length ? `${feedback.length} from the interviewers` : undefined} />
      <CardBody>
        <FeedbackList feedback={feedback} empty="No feedback yet. Interviewers leave it on the interview." showInterview />
      </CardBody>
    </Card>
  ) : null;

  return (
    <ApplicantStageProvider applicationId={id} name={application.name} status={status} changedAt={application.statusChangedAt} canSchedule={canSchedule}>
      <SectionTabs section="hiring" current={hiringPaths.applicants} />
      <AdminPageHeader
        title={application.name}
        back={{ href: applicantsHref(), label: "Applicants" }}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <StageLabel />
            <span>{application.jobTitle}</span>
            {application.departmentName ? <DepartmentChip name={application.departmentName} color={application.departmentColor ?? "slate"} /> : null}
            <span className="text-ink-400">·</span>
            <span>
              Applied <LocalTime value={application.createdAt} format="date" /> via {applicationSources[application.source]}
            </span>
          </span>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canSchedule ? (
              <StageOnly except={["rejected"]}>
                <ScheduleLink applicationId={id} booked={upcoming > 0} />
              </StageOnly>
            ) : null}
            {canEdit ? <CandidateEmailDialog {...emailProps} label="Email" /> : null}
            {canEdit ? whatsapp : null}
            {canDecide ? (
              <StageOnly except={["rejected"]}>
                <RejectDialog applicationId={id} name={application.name} />
              </StageOnly>
            ) : null}
          </div>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="grid min-w-0 content-start gap-5">
          {match ? (
            <Card>
              <CardHeader title="CV Match" description="How the CV compares with the job. It advises; your team decides." />
              <CardBody>
                <CvMatchPanel applicationId={id} match={match} canEdit={canEdit} />
              </CardBody>
            </Card>
          ) : null}

          {status === "selected" ? (
            <Card>
              <CardHeader title="Hiring progress" description={atsStages.selected.hint} />
              <CardBody className="flex flex-wrap items-center gap-3">
                {canDecide ? <HiringProgressSelect applicationId={id} progress={application.hiringProgress} /> : null}
                {canDecide ? <CandidateEmailDialog {...emailProps} template="offer" label="Offer email" /> : null}
                {application.hiredAt ? (
                  <Badge tone="success">
                    Hired <LocalTime value={application.hiredAt} format="date" />
                  </Badge>
                ) : null}
              </CardBody>
            </Card>
          ) : null}

          {status === "rejected" ? (
            <Card>
              <CardHeader
                title="Rejected"
                description={application.rejectedAt ? undefined : "Turned down."}
                actions={
                  canDecide ? (
                    <ActionButton
                      action={reopenApplicantAction.bind(null, id)}
                      variant="ghost"
                      confirm={{ title: `Reopen ${application.name}?`, body: "They go back to the stage they had reached. The rejection is cleared; the history keeps it.", confirmLabel: "Reopen" }}
                    >
                      Reopen
                    </ActionButton>
                  ) : null
                }
              />
              <CardBody className="grid gap-4 text-sm">
                <dl className="grid grid-cols-[120px_minmax(0,1fr)] gap-x-4 gap-y-2.5">
                  <dt className="text-ink-500">Rejected</dt>
                  <dd>{application.rejectedAt ? <LocalTime value={application.rejectedAt} /> : "—"}</dd>
                  <dt className="text-ink-500">Stage reached</dt>
                  <dd>{application.rejectedFrom ? <StageChip status={application.rejectedFrom} /> : "—"}</dd>
                  <dt className="text-ink-500">Internal reason</dt>
                  <dd className="whitespace-pre-line text-ink-800">{application.rejectionReason ?? "—"}</dd>
                  <dt className="text-ink-500">Email</dt>
                  <dd>
                    {application.rejectionEmailStatus === "sent" ? (
                      <Badge tone="success">Sent</Badge>
                    ) : application.rejectionEmailStatus === "failed" ? (
                      <Badge tone="danger">Failed: retry below</Badge>
                    ) : (
                      <Badge tone="neutral">Not sent</Badge>
                    )}
                  </dd>
                </dl>
                {canDecide ? (
                  <div className="flex flex-wrap gap-2">
                    <RejectionReasonDialog applicationId={id} reason={application.rejectionReason} />
                    {application.rejectionEmailStatus !== "sent" ? <CandidateEmailDialog {...emailProps} template="rejection" label="Write rejection email" /> : null}
                  </div>
                ) : null}
              </CardBody>
            </Card>
          ) : null}

          {interviews.length ? interviewsCard : <StageOnly except={["new"]}>{interviewsCard}</StageOnly>}
          {feedback.length ? feedbackCard : <StageOnly except={["new"]}>{feedbackCard}</StageOnly>}

          <Card>
            <CardHeader title="Application" />
            <CardBody className="grid gap-5">
              <div className="flex flex-wrap gap-2">
                {application.cvPath ? <CvDownloadButton applicationId={id} filename={application.cvFilename} /> : <Badge tone="neutral">No CV attached</Badge>}
                <a href={`mailto:${application.email}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium text-ink-800 ring-1 ring-ink-950/10 ring-inset hover:bg-ink-950/[0.05] [&_svg]:size-3.5">
                  <Mail aria-hidden="true" /> {application.email}
                </a>
                {application.phone ? (
                  <a href={`tel:${application.phone.replace(/[^\d+]/g, "")}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium text-ink-800 ring-1 ring-ink-950/10 ring-inset hover:bg-ink-950/[0.05] [&_svg]:size-3.5">
                    <Phone aria-hidden="true" /> {application.phone}
                  </a>
                ) : null}
                {application.portfolioUrl ? (
                  <a
                    href={externalHref(application.portfolioUrl)}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium text-ink-800 ring-1 ring-ink-950/10 ring-inset hover:bg-ink-950/[0.05] [&_svg]:size-3.5"
                  >
                    <ExternalLink aria-hidden="true" /> Portfolio
                  </a>
                ) : null}
              </div>
              {application.screeningAnswers.length ? (
                <div>
                  <h3 className="mb-2 text-[11px] font-semibold tracking-[0.1em] text-ink-500 uppercase">Application questions</h3>
                  <ScreeningAnswers answers={application.screeningAnswers} />
                </div>
              ) : null}
              <div>
                <h3 className="mb-2 text-[11px] font-semibold tracking-[0.1em] text-ink-500 uppercase">Cover letter</h3>
                {application.coverLetter ? (
                  <p className="text-[14.5px] leading-7 whitespace-pre-wrap text-ink-800">{application.coverLetter}</p>
                ) : (
                  <p className="text-sm text-ink-500">No cover letter.</p>
                )}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Emails" />
            <CardBody>
              <EmailHistory
                emails={emails}
                retry={canEdit ? retryCandidateEmailAction : undefined}
                empty={emailReady ? "Nothing sent to them yet. Every email to the candidate is logged here." : "Email isn’t set up yet, so nothing is sent from the admin."}
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="History" />
            <CardBody>
              <ActivityTimeline entries={history} initial={12} empty="Nothing has happened yet." />
            </CardBody>
          </Card>
        </div>

        <aside className="grid content-start gap-5">
          <Card>
            <CardHeader title="Stage" />
            <CardBody className="grid gap-5">
              {canEdit ? <StagePicker applicationId={id} /> : <StageLabel />}
              {canEdit ? <RatingStars applicationId={id} rating={application.rating} /> : null}
              <SourceSelect applicationId={id} source={application.source} disabled={!canEdit} />
              {canEdit && !canDecide ? <p className="text-xs text-ink-500">Selecting or rejecting needs the Decide permission.</p> : null}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Documents" description={can(actor, "hrdocs:view") ? "Files tied to this candidate in HR documents." : undefined} />
            <CardBody>
              <DocumentList documents={documents} empty="No files for this candidate." />
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Team notes" description={notes.length ? `${notes.length}` : undefined} />
            <CardBody className="grid gap-4">
              <NoteList notes={notes} actorId={actor.userId} canDeleteAny={actor.role === "admin"} deleteAction={deleteApplicationNoteAction} />
              {canEdit ? <NoteForm action={addApplicationNoteAction.bind(null, id)} placeholder="Add a note for the team…" /> : null}
            </CardBody>
          </Card>

          {can(actor, "applicants:delete") ? (
            <Card>
              <CardBody className="flex items-center justify-between gap-4">
                <p className="text-xs text-ink-500">Deleting removes the application, its notes and the CV.</p>
                <ActionButton
                  action={deleteApplicationAction.bind(null, id)}
                  variant="ghost"
                  redirectTo={applicantsHref()}
                  className="text-danger-600/80 hover:bg-danger-50 hover:text-danger-600"
                  confirm={{ title: `Delete ${application.name}'s application?`, body: "The application, its notes, interviews and the CV will be permanently deleted." }}
                >
                  Delete
                </ActionButton>
              </CardBody>
            </Card>
          ) : null}
        </aside>
      </div>
    </ApplicantStageProvider>
  );
}
