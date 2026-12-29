import { CalendarDays, FileText, MessageSquareText, Star } from "lucide-react";
import Link from "next/link";
import { atsStages } from "@/config/ats";
import { stageNote } from "@/lib/ats";
import { initials } from "@/lib/text";
import { cn } from "@/lib/utils";
import type { ApplicantCardProps } from "@/types/admin";

const tag = "board-tag";

/** One applicant on the board: who, for which role, when, and their rating, notes and CV at a glance. Clicking opens the drawer. */
export function ApplicantCard({ application, href, received, dragging }: ApplicantCardProps) {
  const stage = atsStages[application.status];
  const note = stageNote(application);
  return (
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
      <div className="flex items-center gap-3">
        <span
          className={cn("grid size-10 shrink-0 place-items-center rounded-xl bg-linear-to-br text-[13px] font-semibold text-night", stage.avatar)}
          aria-hidden="true"
        >
          {initials(application.name) || "?"}
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5">
            <span className={cn("truncate text-sm text-ink-950", application.status === "new" ? "font-semibold" : "font-medium")}>
              {application.name}
            </span>
            {application.status === "new" ? <span className="size-1.5 shrink-0 animate-pulse rounded-full bg-cyan-400" aria-hidden="true" /> : null}
          </p>
          <p className="truncate text-xs text-ink-500">{application.jobTitle}</p>
        </div>
      </div>
      <div className="mt-3.5 flex flex-wrap items-center gap-1 text-[11px]">
        <span className="mr-0.5 inline-flex items-center gap-1 text-ink-500 [&_svg]:size-3">
          <CalendarDays aria-hidden="true" />
          {received}
        </span>
        {note ? <span className={cn(tag, "bg-ink-950/[0.03] text-ink-700 ring-ink-950/[0.06]")}>{note}</span> : null}
        {application.rating ? (
          <span className={cn(tag, "bg-amber-400/10 text-amber-700 ring-amber-400/25 dark:text-amber-300")}>
            <Star className="fill-current" aria-hidden="true" />
            {application.rating}
            <span className="sr-only">out of 5</span>
          </span>
        ) : null}
        {application.noteCount ? (
          <span className={cn(tag, "bg-ink-950/[0.03] text-ink-600 ring-ink-950/[0.06]")}>
            <MessageSquareText aria-hidden="true" />
            {application.noteCount}
            <span className="sr-only">{application.noteCount === 1 ? "note" : "notes"}</span>
          </span>
        ) : null}
        {application.cvPath ? (
          <span className={cn(tag, "ml-auto bg-teal-400/10 text-teal-700 ring-teal-400/30 dark:text-teal-300")}>
            <FileText aria-hidden="true" /> CV
          </span>
        ) : null}
      </div>
    </Link>
  );
}
