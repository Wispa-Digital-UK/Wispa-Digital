import { FileText, MessageSquareText, Star } from "lucide-react";
import Link from "next/link";
import { StageChip } from "@/components/admin/ats/StageChip";
import { initials } from "@/lib/text";
import { formatShortDate } from "@/lib/utils";
import type { ApplicantsTableProps } from "@/types/admin";

/** Applicants in one stage as rows; each row opens the applicant's drawer. */
export function ApplicantsTable({ applications, openHref }: ApplicantsTableProps) {
  return (
    <ul className="divide-y divide-line">
      {applications.map((application) => (
        <li key={application.id}>
          <Link
            href={openHref[application.id]}
            scroll={false}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 py-3.5 transition-colors duration-150 hover:bg-paper/70 focus-visible:outline-offset-[-2px] sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_120px_90px]"
          >
            <span className="flex min-w-0 items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-linear-to-br from-accent-100 to-sun-100 text-xs font-semibold text-accent-800" aria-hidden="true">
                {initials(application.name) || "?"}
              </span>
              <span className="min-w-0">
                <span className={`block truncate text-sm text-ink-950 ${application.status === "new" ? "font-semibold" : "font-medium"}`}>{application.name}</span>
                <span className="block truncate text-xs text-ink-500">{application.email}</span>
              </span>
            </span>
            <span className="truncate text-sm text-ink-700 max-sm:hidden">{application.jobTitle}</span>
            <span className="flex items-center gap-3 text-xs text-ink-500 max-sm:hidden">
              {application.rating ? (
                <span className="inline-flex items-center gap-0.5 font-medium text-sun-700">
                  <Star className="size-3 fill-current" aria-hidden="true" /> {application.rating}
                  <span className="sr-only">out of 5</span>
                </span>
              ) : null}
              {application.noteCount ? (
                <span className="inline-flex items-center gap-1">
                  <MessageSquareText className="size-3" aria-hidden="true" /> {application.noteCount}
                  <span className="sr-only">notes</span>
                </span>
              ) : null}
              {application.cvPath ? <FileText className="size-3.5" aria-label="CV attached" /> : null}
            </span>
            <span className="flex flex-col items-end gap-1 text-xs text-ink-500">
              <StageChip status={application.status} className="sm:hidden" />
              {formatShortDate(application.createdAt)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
