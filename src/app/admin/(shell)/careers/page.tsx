import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { DataTable, DeleteAction, EditAction, RecordCell, TableActions, ViewAction } from "@/components/admin/data-table";
import { JobDetails } from "@/components/admin/details";
import { FlagToggle } from "@/components/admin/row-actions";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/LinkButton";
import { Card } from "@/components/ui/card";
import { employmentTypes, labelFor, workModes } from "@/config/options";
import { countWhere } from "@/lib/array";
import { requirePermission } from "@/lib/session";
import { plural } from "@/lib/text";
import { formatDate } from "@/lib/utils";
import { listJobs } from "@/services/careers";
import { deleteJobAction, moveJobAction, setJobOpenAction } from "./actions";

export const metadata: Metadata = { title: "Job openings" };

export default async function JobsAdminPage() {
  const actor = await requirePermission("careers:manage");
  const jobs = await listJobs(actor);

  return (
    <>
      <AdminPageHeader
        title="Job openings"
        stats={[
          { label: "total", value: jobs.length, tone: "accent" },
          { label: "open", value: countWhere(jobs, (job) => job.isOpen), tone: "success" },
          { label: "closed", value: countWhere(jobs, (job) => !job.isOpen) },
        ]}
        description="Roles listed on the Careers page. Applications arrive in the Applications inbox."
        actions={
          <>
            <LinkButton href="/admin/applications" variant="secondary">
              Applications
            </LinkButton>
            <LinkButton href="/admin/careers/new">
              <Plus aria-hidden="true" /> New opening
            </LinkButton>
          </>
        }
      />
      <Card className="overflow-hidden">
        <DataTable
          caption="Job openings"
          title="Job openings"
          rows={jobs}
          rowKey={(job) => job.id}
          searchText={(job) =>
            `${job.title} ${job.department} ${job.location} ${labelFor(employmentTypes, job.employmentType)} ${labelFor(workModes, job.workMode)}`
          }
          reorder={(job) => ({ label: job.title, action: moveJobAction.bind(null, job.id) })}
          empty={<EmptyState title="No job openings" description="When you're hiring, add a role here." action={<LinkButton href="/admin/careers/new">Add an opening</LinkButton>} />}
          columns={[
            {
              key: "role",
              header: "Role",
              sortValue: (job) => job.title,
              cell: (job) => (
                <RecordCell
                  title={job.title}
                  href={`/admin/careers/${job.id}`}
                  subtitle={`${job.department} · ${job.location} · ${labelFor(employmentTypes, job.employmentType)} · ${labelFor(workModes, job.workMode)}`}
                />
              ),
            },
            {
              key: "open",
              header: "Open",
              sortValue: (job) => (job.isOpen ? 1 : 0),
              cell: (job) => <FlagToggle checked={job.isOpen} label={`Open: ${job.title}`} action={setJobOpenAction.bind(null, job.id)} />,
            },
            {
              key: "closes",
              header: "Closes",
              hideBelow: "lg",
              cellClassName: "whitespace-nowrap text-ink-600",
              sortValue: (job) => job.closesAt,
              cell: (job) => (job.closesAt ? formatDate(job.closesAt) : "—"),
            },
            {
              key: "applications",
              header: "Applications",
              hideBelow: "md",
              sortValue: (job) => job.applicationCount,
              cell: (job) => (
                <Link
                  href={`/admin/applications?job=${job.id}`}
                  aria-label={`${plural(job.applicationCount, "application")} for ${job.title}`}
                  className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-accent-50 px-2 text-xs font-semibold text-accent-700 ring-1 ring-accent-100 transition-colors duration-150 ring-inset hover:bg-accent-100"
                >
                  {job.applicationCount}
                </Link>
              ),
            },
          ]}
          actions={(job) => (
            <TableActions label={job.title}>
              <ViewAction label={job.title} title={job.title} description={`${job.department} · ${job.location}`} editHref={`/admin/careers/${job.id}`}>
                <JobDetails job={job} />
              </ViewAction>
              <EditAction href={`/admin/careers/${job.id}`} label={job.title} />
              <DeleteAction
                action={deleteJobAction.bind(null, job.id)}
                label={job.title}
                title="Delete this job opening?"
                body={
                  <>
                    <strong>{job.title}</strong> will be removed. Existing applications are kept.
                  </>
                }
              />
            </TableActions>
          )}
        />
      </Card>
    </>
  );
}
