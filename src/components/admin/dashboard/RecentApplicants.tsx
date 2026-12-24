import { ArrowRight, Mail, UserRoundSearch } from "lucide-react";
import Link from "next/link";
import { StageChip } from "@/components/admin/ats/StageChip";
import { ExpandableRow } from "@/components/admin/dashboard/ExpandableRow";
import { applicantsHref, hiringPaths } from "@/lib/hiring-links";
import { dashboardRowColumns as rowColumns } from "@/lib/ui-classes";
import type { RecentApplicantsProps } from "@/types/admin";
import { LocalTime } from "@/components/ui/LocalTime";

const action = "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors duration-150";

/** The newest applicants. Each row opens in place to show their stage, contact and cover letter. */
export function RecentApplicants({ applications }: RecentApplicantsProps) {
  return (
    <section aria-labelledby="recent-applicants">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="recent-applicants" className="text-lg">
          Recent applicants
        </h2>
        <Link
          href={hiringPaths.applicants}
          className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-medium text-accent-700 transition-colors duration-150 hover:bg-accent-50"
        >
          Open board <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      {applications.length === 0 ? (
        <div className="flex items-center gap-4 rounded-card bg-card p-6 shadow-soft ring-1 ring-line ring-inset">
          <span className="grid size-11 place-items-center rounded-full bg-sun-50 text-sun-700" aria-hidden="true">
            <UserRoundSearch className="size-5" strokeWidth={1.75} />
          </span>
          <div>
            <p className="font-medium text-ink-950">No applicants yet</p>
            <p className="mt-0.5 text-sm text-ink-500">Applications from the Careers page will appear here.</p>
          </div>
        </div>
      ) : (
        <>
          <div className={`hidden gap-4 px-4 pb-2 text-xs font-medium text-ink-500 sm:grid ${rowColumns}`} aria-hidden="true">
            <span className="pl-[52px]">Applicant</span>
            <span>Role</span>
            <span>Applied</span>
            <span className="w-8" />
          </div>
          <ul className="space-y-2">
            {applications.map((application) => (
              <li key={application.id}>
                <ExpandableRow name={application.name} subtitle={application.email} middle={application.jobTitle} end={<LocalTime value={application.createdAt} />}>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-ink-500">
                    <StageChip status={application.status} />
                    {application.phone ? <span>{application.phone}</span> : null}
                    {application.cvFilename ? <span>· {application.cvFilename}</span> : <span>· No CV</span>}
                  </div>
                  {application.coverLetter ? (
                    <p className="mt-2.5 line-clamp-3 text-sm leading-6 whitespace-pre-wrap text-ink-800">{application.coverLetter}</p>
                  ) : null}
                  <div className="mt-3.5 flex flex-wrap gap-2">
                    <Link href={applicantsHref({ open: application.id })} className={`${action} bg-ink-950 text-card hover:bg-ink-800`}>
                      Review <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                    <a href={`mailto:${application.email}`} className={`${action} text-ink-700 ring-1 ring-line ring-inset hover:bg-paper`}>
                      <Mail className="size-3.5" aria-hidden="true" /> Email
                    </a>
                  </div>
                </ExpandableRow>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
