import { FolderPlus, Mail, Pencil, Phone, Trash2, UserRoundCheck } from "lucide-react";
import Link from "next/link";
import { addLeadNoteAction, convertLeadAction, deleteLeadAction, deleteLeadNoteAction } from "@/app/admin/(shell)/leads/actions";
import { startLeadProjectAction } from "@/app/admin/(shell)/projects/actions";
import { ActivityTimeline } from "@/components/admin/activity/ActivityTimeline";
import { LeadControls } from "@/components/admin/crm/LeadControls";
import { LeadStagePicker } from "@/components/admin/crm/LeadStagePicker";
import { EmailComposer } from "@/components/admin/email/EmailComposer";
import { EmailHistory } from "@/components/admin/email/EmailHistory";
import { NoteForm } from "@/components/admin/notes/NoteForm";
import { NoteList } from "@/components/admin/notes/NoteList";
import { ActionButton } from "@/components/admin/row-actions";
import { leadSourceLabels, leadStages } from "@/config/crm";
import { initials } from "@/lib/text";
import { cn, formatDateTime, formatMoney } from "@/lib/utils";
import type { LeadPanelProps } from "@/types/admin";

const sectionClass = "border-t border-ink-950/[0.06] px-6 py-5";
const headingClass = "mb-3 text-[11px] font-semibold tracking-[0.1em] text-ink-500 uppercase";
const action =
  "inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium transition-[background-color,box-shadow,color] duration-150 [&_svg]:size-3.5";
const ghostAction = cn(action, "bg-ink-950/[0.04] text-ink-800 ring-1 ring-ink-950/10 ring-inset hover:bg-ink-950/[0.08] hover:text-ink-950");

/**
 * Everything about one lead, for the drawer: contact, stage, owner, follow-up, notes and history.
 * `detail` is null while the notes and history load; the rest shows straight away.
 */
export function LeadPanel({ lead, team, detail, failed, onRetry, actorId, canEdit, canDelete, canConvert, canStart, canEmail, canDeleteAnyNote, closeHref }: LeadPanelProps) {
  const loading = detail === null && !failed;
  const stage = leadStages[lead.stage];
  const loadError = (
    <p className="text-sm text-ink-500">
      This couldn’t be loaded.{" "}
      <button type="button" onClick={onRetry} className="font-medium text-accent-700 hover:underline">
        Try again
      </button>
    </p>
  );

  return (
    <>
      <div className="relative overflow-hidden px-6 pt-6 pb-5">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_100%_0%,rgb(45_212_191/0.16),transparent_70%)]" aria-hidden="true" />
        <div className="relative flex items-center gap-4">
          <span
            className={cn("grid size-14 shrink-0 place-items-center rounded-2xl bg-linear-to-br text-lg font-semibold text-night", stage.avatar)}
            aria-hidden="true"
          >
            {initials(lead.name) || "?"}
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-xl font-semibold text-ink-950">{lead.name}</p>
            <p className="truncate text-sm text-ink-500">{lead.company ?? leadSourceLabels[lead.source]}</p>
            <p className="text-xs text-ink-400">Added {formatDateTime(lead.createdAt)}</p>
          </div>
          {lead.budget !== null ? <p className="ml-auto shrink-0 font-display text-lg font-semibold text-ink-950 tabular-nums">{formatMoney(lead.budget)}</p> : null}
        </div>
        <div className="relative mt-5 flex flex-wrap gap-2">
          {canConvert && !lead.clientId ? (
            <ActionButton
              action={convertLeadAction.bind(null, lead.id)}
              variant="primary"
              size="sm"
              confirm={{
                title: `Convert ${lead.name} to a client?`,
                body: "A client record is created from this lead’s details and the lead is marked as won.",
                confirmLabel: "Convert",
              }}
            >
              <UserRoundCheck aria-hidden="true" /> Convert to client
            </ActionButton>
          ) : null}
          {lead.clientId ? (
            <Link href={`/admin/clients?search=${encodeURIComponent(lead.clientName ?? lead.name)}`} className={ghostAction}>
              <UserRoundCheck aria-hidden="true" /> Client · {lead.clientName}
            </Link>
          ) : null}
          {lead.email && canEmail ? (
            <EmailComposer
              recipient={{ owner: { kind: "lead", id: lead.id }, to: lead.email, name: lead.name, subject: "Following up from Wispa Digital" }}
              label="Email"
              className={ghostAction}
            />
          ) : lead.email ? (
            <a href={`mailto:${lead.email}`} className={ghostAction}>
              <Mail aria-hidden="true" /> Email
            </a>
          ) : null}
          {lead.phone ? (
            <a href={`tel:${lead.phone.replace(/[^\d+]/g, "")}`} className={ghostAction}>
              <Phone aria-hidden="true" /> Call
            </a>
          ) : null}
          {canEdit ? (
            <Link href={`/admin/leads/${lead.id}`} className={ghostAction}>
              <Pencil aria-hidden="true" /> Edit
            </Link>
          ) : null}
          {canStart && lead.stage !== "lost" && (lead.clientId || canConvert) ? (
            <ActionButton
              action={startLeadProjectAction.bind(null, lead.id)}
              variant={lead.clientId ? "primary" : "secondary"}
              size="sm"
              confirm={
                lead.clientId
                  ? undefined
                  : {
                      title: `Start a project for ${lead.name}?`,
                      body: "They become a client first and the lead is marked as won. The project starts hidden from them.",
                      confirmLabel: "Start project",
                    }
              }
            >
              <FolderPlus aria-hidden="true" /> Start project
            </ActionButton>
          ) : null}
        </div>
      </div>

      <div className={cn(sectionClass, "grid gap-5")}>
        <LeadStagePicker leadId={lead.id} stage={lead.stage} disabled={!canEdit} />
        <LeadControls lead={lead} team={team} disabled={!canEdit} />
        <p className="text-xs text-ink-500">
          In {stage.label.toLowerCase()} since {formatDateTime(lead.stageChangedAt)}
        </p>
      </div>

      <div className={sectionClass}>
        <h3 className={headingClass}>Contact</h3>
        <dl className="grid grid-cols-[88px_minmax(0,1fr)] gap-x-4 gap-y-2.5 rounded-xl bg-ink-950/[0.03] p-4 text-sm ring-1 ring-ink-950/[0.06]">
          <dt className="text-ink-500">Email</dt>
          <dd className="truncate">
            {lead.email ? (
              <a href={`mailto:${lead.email}`} className="text-accent-700 hover:underline">
                {lead.email}
              </a>
            ) : (
              "—"
            )}
          </dd>
          <dt className="text-ink-500">Phone</dt>
          <dd className="text-ink-900">{lead.phone ?? "—"}</dd>
          <dt className="text-ink-500">Company</dt>
          <dd className="truncate text-ink-900">{lead.company ?? "—"}</dd>
          <dt className="text-ink-500">Source</dt>
          <dd className="text-ink-900">
            {lead.enquiryId ? (
              <Link href={`/admin/enquiries/${lead.enquiryId}`} className="text-accent-700 hover:underline">
                {leadSourceLabels[lead.source]}
              </Link>
            ) : (
              leadSourceLabels[lead.source]
            )}
          </dd>
        </dl>
      </div>

      {lead.details ? (
        <div className={sectionClass}>
          <h3 className={headingClass}>Details</h3>
          <p className="text-[14.5px] leading-7 whitespace-pre-wrap text-ink-800">{lead.details}</p>
        </div>
      ) : null}

      <div className={sectionClass}>
        <h3 className={headingClass}>Notes {detail?.notes.length ? <span className="text-ink-400">· {detail.notes.length}</span> : null}</h3>
        {loading ? (
          <div className="mb-4 h-16 animate-pulse rounded-xl bg-ink-950/[0.04]" aria-busy="true" aria-label="Loading notes" />
        ) : detail ? (
          <NoteList notes={detail.notes} actorId={actorId} canDeleteAny={canDeleteAnyNote} deleteAction={deleteLeadNoteAction} />
        ) : (
          <div className="mb-4">{loadError}</div>
        )}
        {canEdit ? <NoteForm action={addLeadNoteAction.bind(null, lead.id)} placeholder="Log a call, a meeting or the next step…" /> : null}
      </div>

      {detail?.emails.length ? (
        <div className={sectionClass}>
          <h3 className={headingClass}>
            Emails <span className="text-ink-400">· {detail.emails.length}</span>
          </h3>
          <EmailHistory emails={detail.emails} />
        </div>
      ) : null}

      <div className={sectionClass}>
        <h3 className={headingClass}>History</h3>
        {loading ? (
          <div className="h-24 animate-pulse rounded-xl bg-ink-950/[0.04]" aria-busy="true" aria-label="Loading history" />
        ) : detail ? (
          <ActivityTimeline entries={detail.activity} />
        ) : (
          loadError
        )}
      </div>

      {canDelete ? (
        <div className={cn(sectionClass, "flex items-center justify-between gap-4")}>
          <p className="text-xs text-ink-500">Deleting removes the lead and its notes.</p>
          <ActionButton
            action={deleteLeadAction.bind(null, lead.id)}
            variant="ghost"
            size="sm"
            redirectTo={closeHref}
            className="text-danger-600/80 hover:bg-danger-50 hover:text-danger-600"
            confirm={{ title: `Delete ${lead.name}?`, body: "The lead and its notes will be permanently deleted." }}
          >
            <Trash2 aria-hidden="true" /> Delete
          </ActionButton>
        </div>
      ) : null}
    </>
  );
}
