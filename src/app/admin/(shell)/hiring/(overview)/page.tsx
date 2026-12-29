import { BriefcaseBusiness, CalendarClock, FilePen, Inbox, Plus, UserRoundSearch, UsersRound } from "lucide-react";
import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { PipelineCard } from "@/components/admin/dashboard/PipelineCard";
import { RecentApplicants } from "@/components/admin/dashboard/RecentApplicants";
import { StatCard } from "@/components/admin/dashboard/StatCard";
import { DeadlineList } from "@/components/admin/hiring/DeadlineList";
import { DepartmentBreakdown } from "@/components/admin/hiring/DepartmentBreakdown";
import { HiringAttention } from "@/components/admin/hiring/HiringAttention";
import { HiringNumbers } from "@/components/admin/hiring/HiringNumbers";
import { ScreeningSummary } from "@/components/admin/screening/ScreeningSummary";
import { SectionTabs } from "@/components/admin/shell/SectionTabs";
import { LinkButton } from "@/components/ui/LinkButton";
import { DEADLINE_SOON_DAYS, OVERVIEW_LIST_SIZE } from "@/config/hiring";
import { todayIn } from "@/lib/dates";
import { hiringAttention } from "@/lib/hiring";
import { applicantsHref, hiringPaths, jobsHref } from "@/lib/hiring-links";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { plural } from "@/lib/text";
import { firstParam } from "@/lib/utils";
import { idSchema } from "@/lib/validations/common";
import { listRecentApplications } from "@/services/applicants";
import { listJobOptions } from "@/services/careers";
import { countLookAlikes } from "@/services/duplicates";
import { getScreeningOverview, listScreeningProgress } from "@/services/filtered-candidates";
import { getApplicantOverview, getDepartmentHiring, getJobNumbers, getJobOverview, listUpcomingDeadlines } from "@/services/hiring";
import { countInterviews } from "@/services/interviews";
import type { StatCardProps } from "@/types/admin";

export const metadata: Metadata = { title: "Hiring" };

export default async function HiringOverviewPage({ searchParams }: PageProps<"/admin/hiring">) {
  const [actor, params] = await Promise.all([requirePermission("jobs:view"), searchParams]);
  const picked = idSchema.safeParse(firstParam(params.job));
  const canApplicants = can(actor, "applicants:view");
  const [jobs, applicants, departments, deadlines, recent, screening, screeningJobs, interviews, duplicates, numbers, jobOptions] = await Promise.all([
    getJobOverview(actor),
    canApplicants ? getApplicantOverview(actor) : null,
    canApplicants ? getDepartmentHiring(actor) : null,
    listUpcomingDeadlines(actor),
    canApplicants ? listRecentApplications(actor, OVERVIEW_LIST_SIZE) : null,
    canApplicants ? getScreeningOverview(actor) : null,
    canApplicants ? listScreeningProgress(actor) : null,
    can(actor, "interviews:view") ? countInterviews(actor, {}) : null,
    canApplicants ? countLookAlikes(actor) : 0,
    canApplicants ? getJobNumbers(actor, picked.success ? picked.data : null) : null,
    canApplicants ? listJobOptions(actor) : [],
  ]);
  const today = todayIn();

  const jobTile: StatCardProps = {
    label: "Open jobs",
    value: jobs.open,
    href: jobsHref({ status: "open" }),
    icon: BriefcaseBusiness,
    tone: "teal",
    note: `${plural(jobs.openPositions, "position")} to fill`,
  };
  const tiles: StatCardProps[] = applicants
    ? [
        jobTile,
        {
          label: "Applied this week",
          value: applicants.thisWeek,
          href: hiringPaths.applicants,
          icon: UserRoundSearch,
          tone: "violet",
          note: `${applicants.lastWeek} the week before`,
        },
        {
          label: "New to review",
          value: applicants.new,
          href: applicantsHref({ status: "new" }),
          icon: Inbox,
          tone: "sun",
          note: applicants.waiting ? `${applicants.waiting} waiting too long` : "None waiting long",
          attention: applicants.waiting > 0,
        },
        {
          label: "In interviews",
          value: applicants.interviewing,
          href: applicantsHref({ status: "interviewing" }),
          icon: UsersRound,
          tone: "rose",
          note: `${applicants.selected} selected so far`,
        },
      ]
    : [
        jobTile,
        { label: "Drafts", value: jobs.draft, href: jobsHref({ status: "draft" }), icon: FilePen, tone: "sun", note: "Not on the site yet" },
        { label: "Closing soon", value: jobs.closingSoon, href: jobsHref({ status: "open" }), icon: CalendarClock, tone: "rose", note: `Deadline within ${DEADLINE_SOON_DAYS} days` },
        { label: "Closed", value: jobs.closed, href: jobsHref({ status: "closed" }), icon: BriefcaseBusiness, tone: "violet", note: "Applicants kept" },
      ];

  return (
    <>
      <SectionTabs section="hiring" current={hiringPaths.overview} />
      <AdminPageHeader
        title="Hiring"
        titleClassName="bg-linear-to-b from-ink-950 to-ink-500 bg-clip-text text-transparent"
        description="Open roles, where applicants are, and what needs doing next, across every department."
        actions={
          <>
            {canApplicants ? (
              <LinkButton href={hiringPaths.applicants} variant="secondary">
                <UserRoundSearch aria-hidden="true" /> Applicants
              </LinkButton>
            ) : null}
            {can(actor, "jobs:create") ? (
              <LinkButton href={hiringPaths.newJob}>
                <Plus aria-hidden="true" /> New job
              </LinkButton>
            ) : null}
          </>
        }
      />

      <ul className="grid gap-4 motion-safe:animate-rise sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map((tile) => (
          <li key={tile.label}>
            <StatCard {...tile} />
          </li>
        ))}
      </ul>

      <div className="mt-6 grid gap-6 motion-safe:animate-rise motion-safe:[animation-delay:80ms] xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-6">
          <HiringAttention items={hiringAttention({ jobs, applicants, toCheck: screening?.check ?? 0, interviews, duplicates })} />
          {numbers ? <HiringNumbers numbers={numbers} jobs={jobOptions} /> : null}
          {screening && screeningJobs ? <ScreeningSummary overview={screening} jobs={screeningJobs} /> : null}
          {recent ? <RecentApplicants applications={recent} /> : null}
        </div>
        <div className="min-w-0 space-y-6">
          {applicants ? (
            <PipelineCard
              counts={{
                new: applicants.new,
                shortlisted: applicants.shortlisted,
                waitlist: applicants.waitlist,
                interviewing: applicants.interviewing,
                selected: applicants.selected,
                rejected: applicants.rejected,
                talent_pool: applicants.talent_pool,
                withdrawn: applicants.withdrawn,
                all: applicants.total,
              }}
            />
          ) : null}
          <DeadlineList jobs={deadlines} today={today} />
          {departments ? <DepartmentBreakdown rows={departments} /> : null}
        </div>
      </div>
    </>
  );
}
