import { Download, ExternalLink, Mail, Phone, RotateCw, Trash2 } from "lucide-react";
import { deleteApplicationAction, deleteApplicationNoteAction } from "@/app/admin/(shell)/applications/actions";
import { NoteForm } from "@/components/admin/ats/NoteForm";
import { RatingStars } from "@/components/admin/ats/RatingStars";
import { StageChip } from "@/components/admin/ats/StageChip";
import { StagePicker } from "@/components/admin/ats/StagePicker";
import { ActionButton } from "@/components/admin/row-actions";
import { initials } from "@/lib/text";
import { externalHref } from "@/lib/url";
import { cn, formatDateTime } from "@/lib/utils";
import type { ApplicantPanelProps } from "@/types/admin";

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
 * Everything about one applicant, for the drawer: quick actions, stage, rating, contact, cover letter and
 * team notes. `notes` is null while they load; the rest shows straight away.
 */
export function ApplicantPanel({ application, notes, cvUrl, failed, onRetry, actorId, canDeleteAnyNote, closeHref }: ApplicantPanelProps) {
  const loading = notes === null && !failed;
  return (
    <>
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
            <p className="text-xs text-ink-400">Applied {formatDateTime(application.createdAt)}</p>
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

      <div className={cn(sectionClass, "grid gap-5")}>
        <StagePicker applicationId={application.id} status={application.status} />
        <RatingStars applicationId={application.id} rating={application.rating} />
        {application.statusChangedAt ? (
          <p className="text-xs text-ink-500">
            Moved to <StageChip status={application.status} className="mx-0.5 h-5 px-2 text-[11px]" /> {formatDateTime(application.statusChangedAt)}
            {application.statusChangedByName ? ` by ${application.statusChangedByName}` : ""}
          </p>
        ) : null}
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
        ) : notes.length ? (
          <ol className="mb-4 space-y-3">
            {notes.map((note) => (
              <li key={note.id} className="group rounded-xl bg-ink-950/[0.03] px-4 py-3 ring-1 ring-ink-950/[0.06]">
                <div className="flex items-center gap-2 text-xs text-ink-500">
                  <span className="font-semibold text-ink-800">{note.authorName ?? "Former admin"}</span>
                  <span aria-hidden="true">·</span>
                  <time dateTime={new Date(note.createdAt).toISOString()}>{formatDateTime(note.createdAt)}</time>
                  {canDeleteAnyNote || note.authorId === actorId ? (
                    <ActionButton
                      action={deleteApplicationNoteAction.bind(null, note.id)}
                      variant="ghost"
                      size="sm"
                      ariaLabel="Delete note"
                      className="-my-1 ml-auto size-7 px-0 opacity-60 group-hover:opacity-100"
                      confirm={{ title: "Delete this note?", body: "It will be removed for everyone." }}
                    >
                      <Trash2 aria-hidden="true" />
                    </ActionButton>
                  ) : null}
                </div>
                <p className="mt-1.5 text-sm leading-6 whitespace-pre-wrap text-ink-800">{note.body}</p>
              </li>
            ))}
          </ol>
        ) : null}
        <NoteForm applicationId={application.id} />
      </div>

      <div className={cn(sectionClass, "flex items-center justify-between gap-4")}>
        <p className="text-xs text-ink-500">Deleting removes the application, its notes and the CV.</p>
        <ActionButton
          action={deleteApplicationAction.bind(null, application.id)}
          variant="ghost"
          size="sm"
          redirectTo={closeHref}
          className="text-danger-600/80 hover:bg-danger-50 hover:text-danger-600"
          confirm={{ title: `Delete ${application.name}'s application?`, body: "The application, its notes and the CV will be permanently deleted." }}
        >
          <Trash2 aria-hidden="true" /> Delete
        </ActionButton>
      </div>
    </>
  );
}
