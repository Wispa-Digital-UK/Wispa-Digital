import Link from "next/link";
import { applicantsHref, filteredHref, hiringPaths } from "@/lib/hiring-links";
import { STRONG_SCORE } from "@/config/screening";
import type { ScreeningSummaryProps } from "@/types/screening";

/** The Overview's CV screening card: every count links to the people in it. */
export function ScreeningSummary({ overview, jobs }: ScreeningSummaryProps) {
  const counts = [
    { label: "Applicants", value: overview.applicants, href: hiringPaths.applicants },
    { label: "Pending screening", value: overview.waiting, href: filteredHref({ view: "progress" }) },
    { label: "In progress", value: overview.running, href: filteredHref({ view: "progress" }) },
    { label: "CVs analysed", value: overview.analysed, href: filteredHref({ view: "all" }) },
    { label: "Strong matches", value: overview.strong, href: filteredHref({ view: "all", score: STRONG_SCORE }) },
    { label: "Needs review", value: overview.review, href: filteredHref({ view: "review" }) },
    { label: "Shortlisted", value: overview.shortlisted, href: applicantsHref({ status: "shortlisted" }) },
    { label: "Upcoming interviews", value: overview.upcomingInterviews, href: hiringPaths.interviews },
  ];
  return (
    <section aria-labelledby="hiring-screening" className="rounded-panel bg-card p-6 shadow-soft ring-1 ring-line ring-inset">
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
              <Link href={filteredHref({ job: job.jobId })} className="truncate text-ink-800 hover:text-accent-700">
                {job.title}
              </Link>
              <span className="shrink-0 text-ink-500 tabular-nums">
                {job.analysed.toLocaleString("en-GB")} of {job.total.toLocaleString("en-GB")} CVs analysed
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-[13px] text-ink-500">No job screens CVs yet. Switch it on in a job once its skills are listed.</p>
      )}
    </section>
  );
}
