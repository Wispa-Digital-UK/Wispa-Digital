import Link from "next/link";
import { applicantsHref, filteredHref, hiringPaths } from "@/lib/hiring-links";
import type { ScreeningSummaryProps } from "@/types/screening";

/** The Overview's CV screening card: every count links to the people in it. */
export function ScreeningSummary({ overview, jobs }: ScreeningSummaryProps) {
  const counts = [
    { label: "Applicants", value: overview.applicants, href: hiringPaths.applicants },
    { label: "CVs checked", value: overview.analysed, href: filteredHref({ view: "all" }) },
    { label: "Waiting or being checked", value: overview.waiting + overview.running, href: filteredHref({ view: "all" }) },
    { label: "Suggested: Accept", value: overview.accept, href: filteredHref() },
    { label: "Please check", value: overview.check, href: filteredHref({ view: "check" }) },
    { label: "Shortlisted", value: overview.shortlisted, href: applicantsHref({ status: "shortlisted" }) },
    { label: "Upcoming interviews", value: overview.upcomingInterviews, href: hiringPaths.interviews },
  ];
  return (
    <section aria-labelledby="hiring-screening" className="panel-card">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="hiring-screening" className="text-lg">
          CV screening
        </h2>
        <Link href={hiringPaths.filtered} className="text-[13px] font-medium text-accent-700 hover:underline">
          Filtered Candidates
        </Link>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {counts.map((item) => (
          <li key={item.label}>
            <Link href={item.href} className="block h-full rounded-xl bg-ink-950/[0.03] px-4 py-3 transition-colors duration-150 hover:bg-ink-950/[0.06]">
              <span className="block font-display text-xl font-semibold text-ink-950 tabular-nums">{item.value.toLocaleString("en-GB")}</span>
              <span className="text-xs text-ink-500">{item.label}</span>
            </Link>
          </li>
        ))}
      </ul>
      {jobs.length ? (
        <ul className="mt-5 grid gap-2.5">
          {jobs.slice(0, 5).map((job) => (
            <li key={job.jobId} className="flex items-baseline justify-between gap-4 text-[13px]">
              <Link href={filteredHref({ job: job.jobId, view: "all" })} className="truncate text-ink-800 hover:text-accent-700">
                {job.title}
              </Link>
              <span className="shrink-0 text-ink-500 tabular-nums">
                {job.analysed.toLocaleString("en-GB")} of {job.total.toLocaleString("en-GB")} CVs checked
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-[13px] text-ink-500">No job checks CVs yet. Open a job and approve its scoring setup to start.</p>
      )}
    </section>
  );
}
