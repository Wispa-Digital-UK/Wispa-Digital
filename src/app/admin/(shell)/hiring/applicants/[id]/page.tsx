import { ExternalLink, Mail, Phone } from "lucide-react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { addApplicationNoteAction, deleteApplicationNoteAction, retryCandidateEmailAction } from "@/app/admin/(shell)/hiring/applicants/actions";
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
import { DriveCopyLine } from "@/components/admin/drive/DriveCopyLine";
import { ArchiveButton } from "@/components/admin/hiring/ArchiveButton";
import { ArchivedNotice } from "@/components/admin/hiring/ArchivedNotice";
import { ApplicantInterviews } from "@/components/admin/hiring/ApplicantInterviews";
import { CandidateEmailDialog } from "@/components/admin/hiring/CandidateEmailDialog";
import { CandidateLinksList } from "@/components/admin/hiring/CandidateLinksList";
import { CvDownloadButton } from "@/components/admin/hiring/CvDownloadButton";
import { DepartmentChip } from "@/components/admin/hiring/DepartmentChip";
import { DocumentList } from "@/components/admin/hiring/DocumentList";
import { FeedbackList } from "@/components/admin/hiring/FeedbackList";
import { RejectionReasonDialog } from "@/components/admin/hiring/RejectionReasonDialog";
import { RemoveApplicantDialog } from "@/components/admin/hiring/RemoveApplicantDialog";
import { ReopenDialog } from "@/components/admin/hiring/ReopenDialog";
import { SourceSelect } from "@/components/admin/hiring/SourceSelect";
import { ViewCvButton } from "@/components/admin/hiring/ViewCvButton";
import { WhatsAppButton } from "@/components/admin/hiring/WhatsAppButton";
import { NoteForm } from "@/components/admin/notes/NoteForm";
import { NoteList } from "@/components/admin/notes/NoteList";
import { OfferCard } from "@/components/admin/offers/OfferCard";
import { SamePersonCard } from "@/components/admin/people/SamePersonCard";
import { TalentPoolCard } from "@/components/admin/people/TalentPoolCard";
import { DecisionBox } from "@/components/admin/scoring/DecisionBox";
import { DecisionList } from "@/components/admin/scoring/DecisionList";
import { CvMatchPanel } from "@/components/admin/screening/CvMatchPanel";
import { SectionTabs } from "@/components/admin/shell/SectionTabs";
import { Badge } from "@/components/ui/Badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { LocalTime } from "@/components/ui/LocalTime";
import { stageEmails } from "@/config/ats";
import { applicationSources } from "@/config/hiring";
import { linksOf } from "@/lib/candidate-links";
import { todayIn } from "@/lib/dates";
import { canSendEmail } from "@/lib/email";
import { applicantHref, applicantsHref, hiringPaths } from "@/lib/hiring-links";
import { interviewStep } from "@/lib/interviews";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { externalHref } from "@/lib/url";
import { firstParam } from "@/lib/utils";
import { whatsappCountryFor, whatsappMessage, whatsappValues } from "@/lib/whatsapp";
import { idSchema } from "@/lib/validations/common";
import { getApplicantHistory, getApplication, listApplicationNotes, listDecisions } from "@/services/applicants";
import { listApplicantEmails } from "@/services/candidate-emails";
import { getCvMatch } from "@/services/cv-match";
import { listCopiesOf } from "@/services/drive-removal";
import { getCopyNote } from "@/services/drive-status";
import { getSamePerson } from "@/services/duplicates";
import { getHiringSettings } from "@/services/hiring-settings";
import { listApplicantDocuments } from "@/services/hr-documents";
import { listApplicantFeedback, listApplicantInterviews } from "@/services/interviews";
import { getOfferPanel } from "@/services/offers";
import { listJobsFor } from "@/services/talent-pool";
import { getBillingSender } from "@/services/site-settings";

export const metadata: Metadata = { title: "Applicant" };

/** Removing someone also takes their files out of Google Drive, which can take a while. */
export const maxDuration = 300;

/**
 * One candidate, everything in one place: the suggestion and the decision first, then interviews and feedback, files,
 * emails, notes and history.
 */
export default async function ApplicantProfilePage({ params, searchParams }: PageProps<"/admin/hiring/applicants/[id]">) {
  const actor = await requirePermission("applicants:view");
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!idSchema.safeParse(id).success) notFound();
  const canSeeFeedback = can(actor, "interviews:view");
  const [application, notes, history, emails, interviews, feedback, documents, sender, match, decisions, samePerson, offers, settings, copyNote, copies] = await Promise.all([
    getApplication(actor, id),
    listApplicationNotes(actor, id),
    getApplicantHistory(actor, id),
    listApplicantEmails(actor, id),
    listApplicantInterviews(actor, id),
    canSeeFeedback ? listApplicantFeedback(actor, id) : Promise.resolve([]),
    listApplicantDocuments(actor, id),
    getBillingSender(),
    getCvMatch(actor, id),
    listDecisions(actor, id),
    getSamePerson(actor, id),
    getOfferPanel(actor, id),
    getHiringSettings(),
    getCopyNote(actor, id),
    actor.role === "admin" ? listCopiesOf(actor, [id]) : Promise.resolve([]),
  ]);
  if (!application) notFound();
  if (application.joinedTo) redirect(applicantHref(application.joinedTo));

  // For the removal dialog: their other applications' copies go too when they asked for it.
  const otherCopies = actor.role === "admin" && samePerson.others.length ? await listCopiesOf(actor, samePerson.others.map((other) => other.id)) : [];
  // Someone archived is there to read. Restoring them comes before any change.
  const open = !application.archivedAt;
  const canEdit = open && can(actor, "applicants:edit");
  const canDecide = open && can(actor, "applicants:decide");
  const canArchive = can(actor, "applicants:decide");
  const isAdmin = actor.role === "admin";
  const emailReady = canSendEmail();
  const status = application.status;
  const step = interviewStep(interviews, new Date());
  const emailProps = { applicationId: id, name: application.name, email: application.email, jobTitle: application.jobTitle, emailReady };
  // The email HR came to write, from the message after a move.
  const opens = firstParam(query.email);
  const stageEmail = status === "rejected" ? undefined : stageEmails[status];
  const poolJobs = status === "talent_pool" && canDecide ? await listJobsFor(actor, id) : [];
  const canSchedule = open && can(actor, "interviews:create");
  // Moved to Interviewing with nothing booked: ask for a time over WhatsApp first, else just say hello.
  const whatsapp = application.phone ? (
    <WhatsAppButton
      applicationId={id}
      name={application.name}
      phone={application.phone}
      country={whatsappCountryFor(application.jobLocation)}
      message={whatsappMessage(status === "interviewing" && step === "book" ? "awaiting" : "general", whatsappValues(application, sender.name, actor.name))}
    />
  ) : null;

  const interviewsCard = <ApplicantInterviews applicationId={id} status={status} interviews={interviews} actorId={actor.userId} canSchedule={canSchedule} />;
  const feedbackCard = canSeeFeedback ? (
    <Card>
      <CardHeader title="Interview feedback" description={feedback.length ? `${feedback.length} from the interviewers` : undefined} />
      <CardBody>
        <FeedbackList feedback={feedback} empty="No feedback yet. Interviewers leave it on the interview." showInterview />
      </CardBody>
    </Card>
  ) : null;

  return (
    <ApplicantStageProvider application={application} canSchedule={canSchedule}>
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
            {canSchedule ? <ScheduleLink applicationId={id} booked={step === "booked" || step === "feedback"} /> : null}
            {canEdit ? <CandidateEmailDialog {...emailProps} label="Email" /> : null}
            {canEdit ? whatsapp : null}
          </div>
        }
      />

      {application.archivedAt ? (
        <div className="mb-5">
          <ArchivedNotice applicationId={id} archivedAt={application.archivedAt} byName={application.archivedByName} canRestore={canArchive} />
        </div>
      ) : null}

      {/* On a phone the two columns become one list, with the stage right under the decision: cards further down come and go with it. */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="grid min-w-0 content-start gap-5 max-lg:contents">
          <Card className="max-lg:-order-2">
            <CardBody className="grid gap-6">
              <DecisionBox application={application} match={match} canEdit={canEdit} canDecide={canDecide} nextHref={match?.next ? applicantHref(match.next.id) : null} />
              {match ? <CvMatchPanel applicationId={id} name={application.name} match={match} canEdit={canEdit} canDecide={canDecide} /> : null}
            </CardBody>
          </Card>

          {status === "selected" ? (
            <OfferCard
              {...emailProps}
              progress={application.hiringProgress}
              hiredAt={application.hiredAt}
              panel={offers}
              offerDays={settings.limits.offer}
              canDecide={canDecide}
            />
          ) : null}

          {status === "talent_pool" ? (
            <TalentPoolCard applicationId={id} name={application.name} keepUntil={application.keepUntil} today={todayIn()} jobs={poolJobs} canDecide={canDecide} />
          ) : null}

          {stageEmail && canEdit ? (
            <Card>
              <CardBody className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-ink-600">
                  {status === "withdrawn" ? (
                    <>
                      They withdrew{application.withdrawnAt ? <> <LocalTime value={application.withdrawnAt} format="date" /></> : null}. Nothing was emailed.
                    </>
                  ) : (
                    "Moving them here sent no email."
                  )}
                </p>
                <div className="flex flex-wrap gap-2">
                  <CandidateEmailDialog {...emailProps} template={stageEmail.template} label={stageEmail.offer} startOpen={opens === stageEmail.template} />
                  {status === "withdrawn" && canDecide ? <ReopenDialog applicationId={id} name={application.name} cameFrom={application.withdrawnFrom} /> : null}
                </div>
              </CardBody>
            </Card>
          ) : null}

          {status === "rejected" ? (
            <Card>
              <CardHeader
                title="Rejected"
                description={application.rejectedAt ? undefined : "Turned down."}
                actions={
                  canDecide ? <ReopenDialog applicationId={id} name={application.name} cameFrom={application.rejectedFrom} /> : null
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
                    {application.rejectionEmailStatus !== "sent" ? <CandidateEmailDialog {...emailProps} template="rejection" label="Write rejection email" startOpen={opens === "rejection"} /> : null}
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
                {application.cvPath ? (
                  <>
                    <ViewCvButton applicationId={id} name={application.name} filename={application.cvFilename} />
                    <CvDownloadButton applicationId={id} filename={application.cvFilename} />
                  </>
                ) : (
                  <Badge tone="neutral">No CV attached</Badge>
                )}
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
              {application.cvPath && copyNote ? <DriveCopyLine copy={copyNote} /> : null}
              <CandidateLinksList applicationId={id} links={linksOf(application, match?.screenings[0]?.scored?.result.profile)} canEdit={canEdit} />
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

        <aside className="grid content-start gap-5 max-lg:contents">
          <Card className="max-lg:-order-1">
            <CardHeader title="Stage" />
            <CardBody className="grid gap-5">
              {canEdit ? <StagePicker applicationId={id} /> : <StageLabel />}
              {canEdit ? <RatingStars applicationId={id} rating={application.rating} /> : null}
              <SourceSelect applicationId={id} source={application.source} disabled={!canEdit} />
              {canEdit && !canDecide ? <p className="text-xs text-ink-500">Selecting or rejecting needs the Decide permission.</p> : null}
            </CardBody>
          </Card>

          <SamePersonCard person={samePerson} canEdit={canEdit} />

          {decisions.length ? (
            <Card>
              <CardHeader title="Decisions" />
              <CardBody>
                <DecisionList decisions={decisions} />
              </CardBody>
            </Card>
          ) : null}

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
              {!open && !notes.length ? <p className="text-sm text-ink-500">No notes.</p> : null}
              {canEdit ? <NoteForm action={addApplicationNoteAction.bind(null, id)} placeholder="Add a note for the team…" /> : null}
            </CardBody>
          </Card>

          {(canArchive && open) || isAdmin ? (
            <Card>
              <CardBody className="grid gap-4">
                {canArchive && open ? (
                  <div className="flex items-center justify-between gap-4">
                    <p className="text-xs text-ink-500">Archiving takes them off the lists. Everything is kept.</p>
                    <ArchiveButton applicationId={id} archived={false} />
                  </div>
                ) : null}
                {isAdmin ? (
                  <div className="flex items-center justify-between gap-4">
                    <p className="text-xs text-ink-500">Only when they ask us to, or for a mistake.</p>
                    <RemoveApplicantDialog applicationId={id} name={application.name} others={samePerson.others} documents={documents.length} copies={copies} otherCopies={otherCopies} inDrive={copyNote !== null} />
                  </div>
                ) : null}
              </CardBody>
            </Card>
          ) : null}
        </aside>
      </div>
    </ApplicantStageProvider>
  );
}
