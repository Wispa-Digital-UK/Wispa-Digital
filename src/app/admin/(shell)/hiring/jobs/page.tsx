import { Plus, Settings2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { JobCard } from "@/components/admin/hiring/JobCard";
import { JobFilterBar } from "@/components/admin/hiring/JobFilterBar";
import { JobStatusTabs } from "@/components/admin/hiring/JobStatusTabs";
import { SortableList } from "@/components/admin/SortableList";
import { SectionTabs } from "@/components/admin/shell/SectionTabs";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/LinkButton";
import { todayIn } from "@/lib/dates";
import { hiringPaths, jobsHref } from "@/lib/hiring-links";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { singleParams } from "@/lib/url";
import { jobFiltersSchema } from "@/lib/validations/hiring";
import { listJobLocations, listJobs } from "@/services/careers";
import { listDepartments } from "@/services/departments";
import { moveJobAction } from "./actions";
import type { JobAccess } from "@/types/hiring";
import { JOB_STATUSES, type JobStatus } from "@/types/models/hiring";

export const metadata: Metadata = { title: "Job openings" };

export default async function JobsPage({ searchParams }: PageProps<"/admin/hiring/jobs">) {
  const actor = await requirePermission("jobs:view");
  const filters = jobFiltersSchema.parse(singleParams(await searchParams));
  const [{ jobs, counts, total }, departments, locations] = await Promise.all([
    listJobs(actor, filters),
    listDepartments(actor),
    listJobLocations(actor),
  ]);
  const access: JobAccess = {
    create: can(actor, "jobs:create"),
    edit: can(actor, "jobs:edit"),
    publish: can(actor, "jobs:publish"),
    delete: can(actor, "jobs:delete"),
  };
  const today = todayIn();
  const filtered = Boolean(filters.search || filters.department || filters.type || filters.location);
  const tabHrefs = {
    all: jobsHref({ ...filters, status: undefined }),
    ...Object.fromEntries(JOB_STATUSES.map((status) => [status, jobsHref({ ...filters, status })])),
  } as Record<JobStatus | "all", string>;

  return (
    <>
      <SectionTabs section="hiring" current={hiringPaths.jobs} />
      <AdminPageHeader
        title="Job openings"
        titleClassName="bg-linear-to-b from-ink-950 to-ink-500 bg-clip-text text-transparent"
        description="Every role, by department. Only open jobs are on the Careers page and take applications; closing one keeps its applicants."
        actions={
          <>
            {access.edit ? (
              <LinkButton href={hiringPaths.settings} variant="secondary">
                <Settings2 aria-hidden="true" /> Departments
              </LinkButton>
            ) : null}
            {access.create ? (
              <LinkButton href={hiringPaths.newJob}>
                <Plus aria-hidden="true" /> New job
              </LinkButton>
            ) : null}
          </>
        }
      />

      <div className="space-y-4 motion-safe:animate-rise">
        <JobFilterBar
          filters={filters}
          departments={departments.map((department) => ({ value: department.id, label: department.name }))}
          locations={locations}
          resetHref={jobsHref({ status: filters.status })}
        />
        <JobStatusTabs status={filters.status} counts={counts} hrefs={tabHrefs} />
      </div>

      <section aria-label="Jobs" className="mt-5 motion-safe:animate-rise motion-safe:[animation-delay:80ms]">
        {jobs.length ? (
          <SortableList
            items={jobs.map((job) => ({ id: job.id, label: job.title, content: <JobCard job={job} today={today} access={access} /> }))}
            action={moveJobAction}
            canMove={access.edit && jobs.length > 1}
            className="space-y-3"
          />
        ) : (
          <div className="rounded-3xl bg-card shadow-soft ring-1 ring-line">
            {total === 0 ? (
              <EmptyState
                title="No job openings yet"
                description="Start with a draft: it stays private until you publish it to the Careers page."
                action={access.create ? <LinkButton href={hiringPaths.newJob}>Create the first job</LinkButton> : undefined}
              />
            ) : (
              <EmptyState
                title={filtered ? "No jobs match these filters" : "No jobs here"}
                description={filtered ? "Try another department, type or location." : "Jobs show up here when they move to this status."}
                action={
                  filtered ? (
                    <Link href={jobsHref({ status: filters.status })} className="text-sm font-medium text-accent-700 hover:underline">
                      Clear the filters
                    </Link>
                  ) : undefined
                }
              />
            )}
          </div>
        )}
      </section>
    </>
  );
}
