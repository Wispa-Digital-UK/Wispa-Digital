import Link from "next/link";
import { Download, ExternalLink, Mail, Phone, RotateCw, UserRound } from "lucide-react";
import { addApplicationNoteAction, deleteApplicationNoteAction } from "@/app/admin/(shell)/hiring/applicants/actions";
import { ApplicantStageProvider } from "@/components/admin/ats/ApplicantStageProvider";
import { LastMove } from "@/components/admin/ats/LastMove";
import { RatingStars } from "@/components/admin/ats/RatingStars";
import { ScreeningAnswers } from "@/components/admin/ats/ScreeningAnswers";
import { StageChip } from "@/components/admin/ats/StageChip";
import { StagePicker } from "@/components/admin/ats/StagePicker";
import { ArchiveButton } from "@/components/admin/hiring/ArchiveButton";
import { ArchivedNotice } from "@/components/admin/hiring/ArchivedNotice";
import { ViewCvButton } from "@/components/admin/hiring/ViewCvButton";
import { NoteForm } from "@/components/admin/notes/NoteForm";
import { NoteList } from "@/components/admin/notes/NoteList";
import { DecisionBox } from "@/components/admin/scoring/DecisionBox";
import { CvMatchPanel } from "@/components/admin/screening/CvMatchPanel";
import { applicantHref } from "@/lib/hiring-links";
import { initials } from "@/lib/text";
import { externalHref } from "@/lib/url";
import { cn } from "@/lib/utils";
import type { ApplicantPanelProps } from "@/types/admin";
import { LocalTime } from "@/components/ui/LocalTime";

const sectionClass = "border-t border-ink-950/[0.06] px-6 py-5";
const headingClass = "mb-3 text-[11px] font-semibold tracking-[0.1em] text-ink-500 uppercase";
const action =
  "inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium transition-[background-color,box-shadow,color] duration-150 [&_svg]:size-3.5";
const primaryAction = cn(
  action,
  "bg-linear-to-r from-teal-400 to-cyan-400 text-on-accent shadow-[0_6px_20px_-8px_rgb(45_212_191/0.6)] hover:shadow-[0_8px_26px_-6px_rgb(45_212_191/0.75)]",
);
const ghostAction = cn(action, "bg-ink-950/[0.04] text-ink-800 ring-1 ring-ink-950/10 ring-inset hover:bg-ink-950/[0.08] hover:text-ink-950");

/**
 * Everything about one applicant, for the drawer: quick actions, the suggestion with the decision, the score, stage, rating,
 * contact, cover letter and team notes. `notes` is null while they load; the rest shows straight away.
 */
export function ApplicantPanel({ application, notes, cvUrl, match, canEdit, canDecide, canSchedule, canArchive, failed, onRetry, actorId, canDeleteAnyNote, closeHref }: ApplicantPanelProps) {
  const loading = notes === null && !failed;
  return (
    <ApplicantStageProvider application={application} canSchedule={canSchedule}>
      <div className="relative overflow-hidden px-6 pt-6 pb-5">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_100%_0%,rgb(45_212_191/0.16),transparent_70%)]" aria-hidden="true" />
        <div className="relative flex items-center gap-4">
          <span
            className="grid size-14 shrink-0 place-items-center rounded-2xl bg-linear-to-br from-teal-400 to-cyan-400 text-lg font-semibold text-on-accent shadow-[0_10px_28px_-12px_rgb(45_212_191/0.7)]"
            aria-hidden="true"
          >
            {initials(application.name) || "?"}
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-xl font-semibold text-ink-950">{application.name}</p>
            <p className="truncate text-sm text-ink-500">{application.jobTitle}</p>
            <p className="text-xs text-ink-400">Applied <LocalTime value={application.createdAt} /></p>
          </div>
        </div>
        <div className="relative mt-5 flex flex-wrap gap-2">
          {cvUrl ? (
            <a href={cvUrl} className={primaryAction} rel="noreferrer">
              <Download aria-hidden="true" /> Download CV
            </a>
          ) : application.cvPath && loading ? (
            <span className={cn(primaryAction, "cursor-progress opacity-60")} aria-disabled="true">
              <Download aria-hidden="true" /> Preparing CV…
            </span>
          ) : application.cvPath ? (
            <button type="button" onClick={onRetry} className={cn(ghostAction, "text-danger-600 ring-danger-600/30")}>
              <RotateCw aria-hidden="true" /> CV link failed · Retry
            </button>
          ) : (
            <span className="inline-flex h-9 items-center rounded-lg bg-ink-950/[0.04] px-3 text-xs text-ink-500">No CV attached</span>
          )}
          {application.cvPath ? <ViewCvButton applicationId={application.id} name={application.name} filename={application.cvFilename} className={ghostAction} /> : null}
          <Link href={applicantHref(application.id)} className={ghostAction}>
            <UserRound aria-hidden="true" /> Full profile
          </Link>
          <a href={`mailto:${application.email}`} className={ghostAction}>
            <Mail aria-hidden="true" /> Email
          </a>
          {application.phone ? (
            <a href={`tel:${application.phone.replace(/[^\d+]/g, "")}`} className={ghostAction}>
              <Phone aria-hidden="true" /> Call
            </a>
          ) : null}
          {application.portfolioUrl ? (
            <a href={externalHref(application.portfolioUrl)} target="_blank" rel="noopener noreferrer nofollow" className={ghostAction}>
              <ExternalLink aria-hidden="true" /> Portfolio
            </a>
          ) : null}
        </div>
      </div>

      {application.archivedAt ? (
        <div className="px-6 pb-5">
          <ArchivedNotice applicationId={application.id} archivedAt={application.archivedAt} byName={application.archivedByName} canRestore={canArchive} />
        </div>
      ) : null}

      <div className={sectionClass}>
        <DecisionBox application={application} match={match} canEdit={canEdit} canDecide={canDecide} nextHref={match?.next ? `${closeHref}${closeHref.includes("?") ? "&" : "?"}open=${match.next.id}` : null} />
      </div>

      <div className={sectionClass}>
        <h3 className={headingClass}>What the CV shows</h3>
        {match ? (
          <CvMatchPanel applicationId={application.id} name={application.name} match={match} canEdit={canEdit} canDecide={canDecide} />
        ) : loading ? (
          <div className="h-20 animate-pulse rounded-xl bg-ink-950/[0.04]" aria-busy="true" aria-label="Loading the score" />
        ) : (
          <p className="text-sm text-ink-500">The score couldn’t be loaded.</p>
        )}
      </div>

      <div className={cn(sectionClass, "grid gap-5")}>
        {application.archivedAt ? (
          <StageChip status={application.status} />
        ) : (
          <>
            <StagePicker applicationId={application.id} />
            <RatingStars applicationId={application.id} rating={application.rating} />
          </>
        )}
        <LastMove application={application} />
      </div>

      <div className={sectionClass}>
        <h3 className={headingClass}>Contact</h3>
        <dl className="grid grid-cols-[80px_minmax(0,1fr)] gap-x-4 gap-y-2.5 rounded-xl bg-ink-950/[0.03] p-4 text-sm ring-1 ring-ink-950/[0.06]">
          <dt className="text-ink-500">Email</dt>
          <dd className="truncate">
            <a href={`mailto:${application.email}`} className="text-accent-700 hover:underline">
              {application.email}
            </a>
          </dd>
          <dt className="text-ink-500">Phone</dt>
          <dd className="text-ink-900">{application.phone ?? "—"}</dd>
          <dt className="text-ink-500">CV file</dt>
          <dd className="truncate text-ink-900">{application.cvFilename ?? "—"}</dd>
        </dl>
      </div>

      {application.screeningAnswers.length ? (
        <div className={sectionClass}>
          <h3 className={headingClass}>Application questions</h3>
          <ScreeningAnswers answers={application.screeningAnswers} />
        </div>
      ) : null}

      <div className={sectionClass}>
        <h3 className={headingClass}>Cover letter</h3>
        {application.coverLetter ? (
          <p className="text-[14.5px] leading-7 whitespace-pre-wrap text-ink-800">{application.coverLetter}</p>
        ) : (
          <p className="text-sm text-ink-500">No cover letter.</p>
        )}
      </div>

      <div className={sectionClass}>
        <h3 className={headingClass}>Team notes {notes?.length ? <span className="text-ink-400">· {notes.length}</span> : null}</h3>
        {loading ? (
          <div className="mb-4 h-16 animate-pulse rounded-xl bg-ink-950/[0.04]" aria-busy="true" aria-label="Loading notes" />
        ) : !notes ? (
          <p className="mb-4 text-sm text-ink-500">
            Notes couldn’t be loaded.{" "}
            <button type="button" onClick={onRetry} className="font-medium text-accent-700 hover:underline">
              Try again
            </button>
          </p>
        ) : (
          <NoteList notes={notes} actorId={actorId} canDeleteAny={canDeleteAnyNote} deleteAction={deleteApplicationNoteAction} />
        )}
        {application.archivedAt ? null : <NoteForm action={addApplicationNoteAction.bind(null, application.id)} placeholder="Add a note for the team… (interview feedback, next steps)" />}
      </div>

      {canArchive && !application.archivedAt ? (
        <div className={cn(sectionClass, "flex items-center justify-between gap-4")}>
          <p className="text-xs text-ink-500">Archiving takes them off the lists. Everything is kept.</p>
          <ArchiveButton applicationId={application.id} archived={false} redirectTo={closeHref} />
        </div>
      ) : null}
    </ApplicantStageProvider>
  );
}
