import { Download } from "lucide-react";
import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { FilterTabs } from "@/components/admin/FilterTabs";
import { JobPicker } from "@/components/admin/reports/JobPicker";
import { ReportTableView } from "@/components/admin/reports/ReportTableView";
import { SectionTabs } from "@/components/admin/shell/SectionTabs";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/LinkButton";
import { reportViews } from "@/config/scoring";
import { hiringPaths, jobScoringHref, reportExportHref, reportsHref } from "@/lib/hiring-links";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { singleParams } from "@/lib/url";
import { buttonClasses } from "@/lib/ui-classes";
import { reportParamsSchema } from "@/lib/validations/scoring";
import { getHiringReport, listReportJobs } from "@/services/hiring-reports";
import { REPORT_VIEWS } from "@/types/reports";

export const metadata: Metadata = { title: "Hiring reports" };

/** A job's CV screening in tables, the same five as its Excel file. */
export default async function HiringReportsPage({ searchParams }: PageProps<"/admin/hiring/reports">) {
  const actor = await requirePermission("applicants:view");
  const params = reportParamsSchema.parse(singleParams(await searchParams));
  const jobs = await listReportJobs(actor);
  const job = jobs.find((item) => item.id === params.job) ?? jobs[0];
  const report = job?.approved ? await getHiringReport(actor, job.id) : null;
  const { view } = params;

  return (
    <>
      <SectionTabs section="hiring" current={hiringPaths.reports} />
      <AdminPageHeader
        title="Reports"
        titleClassName="bg-linear-to-b from-ink-950 to-ink-500 bg-clip-text text-transparent"
        description="One job’s candidates side by side, ready to share. Every recommendation is a suggestion."
        actions={
          report && can(actor, "applicants:export") ? (
            <a href={reportExportHref(job.id)} className={buttonClasses()} download>
              <Download aria-hidden="true" /> Download Excel
            </a>
          ) : null
        }
      />
      {!job ? (
        <EmptyState title="No jobs yet" description="Add a job opening, and its report appears here." action={<LinkButton href={hiringPaths.jobs}>Open job openings</LinkButton>} />
      ) : (
        <div className="grid grid-cols-1 gap-5">
          <JobPicker jobs={jobs} job={job.id} view={view} />
          {report ? (
            <section aria-label={reportViews[view].label} className="min-w-0 overflow-hidden rounded-3xl bg-card shadow-soft ring-1 ring-line">
              <FilterTabs label="Report" tabs={REPORT_VIEWS.map((value) => ({ label: reportViews[value].label, href: reportsHref({ job: job.id, view: value }), active: value === view }))} />
              <p className="border-b border-line px-5 py-3 text-[13px] text-ink-500">{reportViews[view].hint}</p>
              {view === "summary" ? (
                <div className="grid grid-cols-1 2xl:grid-cols-[380px_minmax(0,1fr)] 2xl:divide-x 2xl:divide-line">
                  <ReportTableView caption="Numbers for this job" table={report.summary.metrics} />
                  <ReportTableView caption="Top 10 candidates" table={report.summary.top} />
                </div>
              ) : view === "rubric" ? (
                <div className="grid grid-cols-1 gap-6 pb-5">
                  <ReportTableView caption="Categories and points" table={report.rubric.categories} />
                  <ReportTableView caption="Recommendation rules" table={report.rubric.rules} />
                  <p className="px-5 text-[13px] leading-5 text-ink-600">{report.rubric.notes}</p>
                </div>
              ) : view === "duplicates" && !report.duplicates.rows.length ? (
                <EmptyState title="No duplicates" description="People who sent more than one CV for this job are listed here." />
              ) : view === "duplicates" ? (
                <ReportTableView caption={reportViews.duplicates.label} table={report.duplicates} />
              ) : report.evaluation.rows.length ? (
                <ReportTableView key={`${job.id}-${view}`} caption={reportViews[view].label} table={report[view]} sticky={2} sortable />
              ) : (
                <EmptyState title="No CV is scored yet" description="Results appear here as this job’s CVs are checked." />
              )}
            </section>
          ) : (
            <section className="rounded-3xl bg-card shadow-soft ring-1 ring-line">
              <EmptyState
                title="Scoring isn’t set up for this job"
                description="The report is built from the job’s scoring setup. Approve it first."
                action={can(actor, "jobs:edit") ? <LinkButton href={jobScoringHref(job.id)}>Set up scoring</LinkButton> : undefined}
              />
            </section>
          )}
        </div>
      )}
    </>
  );
}
