import { BellRing, Building2, CalendarDays, FileSignature, Mail, MessageSquareText } from "lucide-react";
import Link from "next/link";
import { leadPriorityLabels, leadStages } from "@/config/crm";
import { initials } from "@/lib/text";
import { cn, formatMoney } from "@/lib/utils";
import type { LeadCardProps } from "@/types/admin";

const tag = "inline-flex h-6 items-center gap-1 rounded-md px-1.25 font-medium ring-1 ring-inset [&_svg]:size-3";

const quickButton =
  "grid size-7 place-items-center rounded-md text-ink-600 transition-colors duration-150 hover:bg-ink-950/[0.06] hover:text-ink-950 [&_svg]:size-3.5";

const priorityTag = {
  low: "bg-ink-950/[0.03] text-ink-600 ring-ink-950/[0.06]",
  medium: "bg-teal-400/10 text-teal-700 ring-teal-400/25 dark:text-teal-300",
  high: "bg-amber-400/10 text-amber-700 ring-amber-400/25 dark:text-amber-300",
  urgent: "bg-danger-50 text-danger-600 ring-danger-600/20",
};

/**
 * One lead on the board: who, which company, what it is worth, and its follow-up at a glance. Clicking opens
 * the drawer; on hover (or keyboard focus) shortcuts appear to email the lead or start a proposal.
 */
export function LeadCard({ lead, href, meta, dragging, quick, onEmail }: LeadCardProps) {
  const stage = leadStages[lead.stage];
  const canEmail = Boolean(quick?.email && lead.email && onEmail);
  const canPropose = Boolean(quick?.propose && lead.stage !== "lost");
  return (
    <div className="group/card relative">
      <Link
        href={href}
        scroll={false}
        draggable={false}
        className={cn(
          "group relative block rounded-xl border border-ink-950/[0.08] bg-card p-3.5 shadow-[0_1px_2px_rgb(0_0_0/0.05)] transition-[translate,border-color,box-shadow] duration-200 ease-out hover:-translate-y-0.5 focus-visible:outline-offset-2",
          stage.glow,
          dragging && "rotate-[1.5deg] opacity-60",
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className={cn("truncate text-sm text-ink-950", lead.stage === "new" ? "font-semibold" : "font-medium")}>{lead.name}</p>
            <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-ink-500">
              {lead.company ? (
                <>
                  <Building2 className="size-3 shrink-0" aria-hidden="true" />
                  {lead.company}
                </>
              ) : (
                (lead.email ?? lead.phone)
              )}
            </p>
          </div>
          <p className="shrink-0 text-sm font-semibold text-ink-900 tabular-nums">{lead.budget === null ? "" : formatMoney(lead.budget)}</p>
        </div>
        <div className="mt-3.5 flex flex-wrap items-center gap-1 text-[11px]">
          {meta?.followUp ? (
            <span
              className={cn(
                tag,
                lead.followUpOverdue ? "bg-danger-50 text-danger-600 ring-danger-600/20" : "bg-ink-950/[0.03] text-ink-600 ring-ink-950/[0.06]",
              )}
            >
              <BellRing aria-hidden="true" />
              <span className="sr-only">Follow up</span>
              {meta.followUp}
            </span>
          ) : meta ? (
            <span className="mr-0.5 inline-flex items-center gap-1 text-ink-500 [&_svg]:size-3">
              <CalendarDays aria-hidden="true" />
              {meta.added}
            </span>
          ) : null}
          {lead.priority !== "medium" ? (
            <span className={cn(tag, priorityTag[lead.priority])}>
              {leadPriorityLabels[lead.priority]}
              <span className="sr-only">priority</span>
            </span>
          ) : null}
          {lead.noteCount ? (
            <span className={cn(tag, "bg-ink-950/[0.03] text-ink-600 ring-ink-950/[0.06]")}>
              <MessageSquareText aria-hidden="true" />
              {lead.noteCount}
              <span className="sr-only">{lead.noteCount === 1 ? "note" : "notes"}</span>
            </span>
          ) : null}
          {lead.assignedToName ? (
            <span
              title={lead.assignedToName}
              className={cn("ml-auto grid size-6 place-items-center rounded-full bg-linear-to-br text-[10px] font-semibold text-night", stage.avatar)}
            >
              {initials(lead.assignedToName)}
              <span className="sr-only">Assigned to {lead.assignedToName}</span>
            </span>
          ) : null}
        </div>
      </Link>
      {canEmail || canPropose ? (
        <div
          className="absolute right-2.5 bottom-2.5 flex gap-0.5 rounded-lg bg-card p-0.5 opacity-0 shadow-[0_2px_8px_rgb(0_0_0/0.12)] ring-1 ring-ink-950/10 transition-[opacity,translate] duration-200 group-hover/card:-translate-y-0.5 group-hover/card:opacity-100 focus-within:opacity-100"
          role="group"
          aria-label={`Shortcuts for ${lead.name}`}
        >
          {canEmail ? (
            <button type="button" className={quickButton} aria-label={`Email ${lead.name}`} title="Email" onClick={() => onEmail?.(lead)}>
              <Mail aria-hidden="true" />
            </button>
          ) : null}
          {canPropose ? (
            <Link
              href={lead.clientId ? `/admin/proposals/new?client=${lead.clientId}` : `/admin/proposals/new?lead=${lead.id}`}
              className={quickButton}
              aria-label={`New proposal for ${lead.name}`}
              title="New proposal"
              draggable={false}
            >
              <FileSignature aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
