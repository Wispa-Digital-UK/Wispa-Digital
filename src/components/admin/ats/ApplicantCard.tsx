import { FileText, MessageSquareText, Star } from "lucide-react";
import Link from "next/link";
import { atsStages } from "@/config/ats";
import { initials } from "@/lib/text";
import { cn } from "@/lib/utils";
import type { ApplicantCardProps } from "@/types/admin";

/** One applicant on the board: who, for which role, when, and their rating, notes and CV at a glance. */
export function ApplicantCard({ application, href, received, dragging }: ApplicantCardProps) {
  const stage = atsStages[application.status];
  return (
    <Link
      href={href}
      scroll={false}
      draggable={false}
      className={cn(
        "group relative block overflow-hidden rounded-2xl border border-line bg-card p-3.5 pl-4 shadow-soft transition-[box-shadow,transform,border-color] duration-200",
        "before:absolute before:inset-y-3 before:left-0 before:w-[3px] before:rounded-r-full",
        stage.edge,
        "hover:-translate-y-0.5 hover:border-ink-200 hover:shadow-raised focus-visible:outline-offset-2",
        dragging && "rotate-[1.5deg] opacity-60 shadow-lift",
      )}
    >
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-linear-to-br from-accent-100 to-sun-100 text-xs font-semibold text-accent-800" aria-hidden="true">
          {initials(application.name) || "?"}
        </span>
        <div className="min-w-0 flex-1">
          <p className={cn("truncate text-sm text-ink-950", application.status === "new" ? "font-semibold" : "font-medium")}>{application.name}</p>
          <p className="truncate text-xs text-ink-500">{application.jobTitle}</p>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-3 text-[11px] text-ink-500">
        <span>{received}</span>
        {application.rating ? (
          <span className="inline-flex items-center gap-0.5 font-medium text-sun-700">
            <Star className="size-3 fill-current" aria-hidden="true" />
            {application.rating}
            <span className="sr-only">out of 5</span>
          </span>
        ) : null}
        {application.noteCount ? (
          <span className="inline-flex items-center gap-1">
            <MessageSquareText className="size-3" aria-hidden="true" />
            {application.noteCount}
            <span className="sr-only">{application.noteCount === 1 ? "note" : "notes"}</span>
          </span>
        ) : null}
        {application.cvPath ? (
          <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-paper px-2 py-0.5 font-medium text-ink-600">
            <FileText className="size-3" aria-hidden="true" /> CV
          </span>
        ) : null}
      </div>
    </Link>
  );
}
