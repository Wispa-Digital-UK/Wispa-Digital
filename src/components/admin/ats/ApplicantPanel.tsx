import { Download, ExternalLink, Mail, Phone, Trash2 } from "lucide-react";
import { deleteApplicationAction, deleteApplicationNoteAction } from "@/app/admin/(shell)/applications/actions";
import { NoteForm } from "@/components/admin/ats/NoteForm";
import { RatingStars } from "@/components/admin/ats/RatingStars";
import { StageChip } from "@/components/admin/ats/StageChip";
import { StagePicker } from "@/components/admin/ats/StagePicker";
import { ActionButton } from "@/components/admin/row-actions";
import { initials } from "@/lib/text";
import { buttonClasses } from "@/lib/ui-classes";
import { externalHref } from "@/lib/url";
import { formatDateTime } from "@/lib/utils";
import type { ApplicantPanelProps } from "@/types/admin";

const sectionClass = "border-t border-line px-6 py-5";
const headingClass = "mb-3 text-[11px] font-semibold tracking-[0.1em] text-ink-500 uppercase";

/** Everything about one applicant, for the drawer: contact, CV, stage, rating, cover letter and team notes. */
export function ApplicantPanel({ application, notes, cvUrl, actorId, canDeleteAnyNote, closeHref }: ApplicantPanelProps) {
  return (
    <>
      <div className="relative overflow-hidden px-6 pt-6 pb-5">
        <div className="pointer-events-none absolute -top-24 -right-16 size-64 rounded-full bg-accent-200/40 blur-3xl" aria-hidden="true" />
        <div className="relative flex items-center gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-linear-to-br from-sun-400 to-accent-400 text-lg font-semibold text-on-accent shadow-glow" aria-hidden="true">
            {initials(application.name) || "?"}
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-xl font-semibold text-ink-950">{application.name}</p>
            <p className="truncate text-sm text-ink-500">
              {application.jobTitle} · applied {formatDateTime(application.createdAt)}
            </p>
          </div>
        </div>
        <div className="relative mt-5 flex flex-wrap gap-2">
          {cvUrl ? (
            <a href={cvUrl} className={buttonClasses("primary", "sm")} rel="noreferrer">
              <Download aria-hidden="true" /> Download CV
            </a>
          ) : (
            <span className="inline-flex h-8 items-center rounded-lg bg-paper px-3 text-xs text-ink-500">No CV attached</span>
          )}
          <a href={`mailto:${application.email}`} className={buttonClasses("secondary", "sm")}>
            <Mail aria-hidden="true" /> Email
          </a>
          {application.phone ? (
            <a href={`tel:${application.phone.replace(/[^\d+]/g, "")}`} className={buttonClasses("secondary", "sm")}>
              <Phone aria-hidden="true" /> Call
            </a>
          ) : null}
          {application.portfolioUrl ? (
            <a href={externalHref(application.portfolioUrl)} target="_blank" rel="noopener noreferrer nofollow" className={buttonClasses("secondary", "sm")}>
              <ExternalLink aria-hidden="true" /> Portfolio
            </a>
          ) : null}
        </div>
      </div>

      <div className={`${sectionClass} grid gap-5`}>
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
        <dl className="grid grid-cols-[96px_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-sm">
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
        <h3 className={headingClass}>Team notes {notes.length ? <span className="text-ink-400">· {notes.length}</span> : null}</h3>
        {notes.length ? (
          <ol className="mb-4 space-y-3">
            {notes.map((note) => (
              <li key={note.id} className="group rounded-2xl bg-paper px-4 py-3">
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

      <div className={`${sectionClass} flex items-center justify-between gap-4`}>
        <p className="text-xs text-ink-500">Deleting removes the application, its notes and the CV.</p>
        <ActionButton
          action={deleteApplicationAction.bind(null, application.id)}
          variant="ghost"
          size="sm"
          redirectTo={closeHref}
          className="text-danger-600 hover:bg-danger-50"
          confirm={{ title: `Delete ${application.name}'s application?`, body: "The application, its notes and the CV will be permanently deleted." }}
        >
          <Trash2 aria-hidden="true" /> Delete
        </ActionButton>
      </div>
    </>
  );
}
