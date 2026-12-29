import { ExternalLink, Users } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { CreatedNotice } from "@/components/admin/CreatedNotice";
import { DepartmentChip } from "@/components/admin/hiring/DepartmentChip";
import { JobApprovalBar } from "@/components/admin/hiring/JobApprovalBar";
import { JobStatusBadge } from "@/components/admin/hiring/JobStatusBadge";
import { JobStatusButtons } from "@/components/admin/hiring/JobStatusButtons";
import { JobOpeningForm } from "@/components/forms/JobOpeningForm";
import { LinkButton } from "@/components/ui/LinkButton";
import { jobPath } from "@/lib/content-paths";
import { applicantsHref, hiringPaths } from "@/lib/hiring-links";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { idSchema } from "@/lib/validations/common";
import { listTeamOptions } from "@/services/admin-users";
import { getJob, listJobLocations } from "@/services/careers";
import { listDepartmentOptions } from "@/services/departments";
import { getHiringSettings } from "@/services/hiring-settings";
import { getJobTeam } from "@/services/job-approval";
import { getJobScoring } from "@/services/job-scoring";
import { updateJobAction } from "../actions";

export const metadata: Metadata = { title: "Edit job opening" };

export default async function EditJobPage({ params, searchParams }: PageProps<"/admin/hiring/jobs/[id]">) {
  const actor = await requirePermission("jobs:edit");
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!idSchema.safeParse(id).success) notFound();
  const job = await getJob(actor, id);
  if (!job) notFound();
  const [departments, locations, scoring, staff, team, settings] = await Promise.all([
    listDepartmentOptions(actor, job.departmentId),
    listJobLocations(actor),
    getJobScoring(actor, id),
    listTeamOptions(),
    getJobTeam(actor, id),
    getHiringSettings(),
  ]);
  const canPublish = can(actor, "jobs:publish");
  const menuJob = { id: job.id, title: job.title, slug: job.slug, status: job.status, position: job.position, applicationCount: job.applicationCount };

  return (
    <>
      <AdminPageHeader
        title={job.title}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <DepartmentChip name={job.department} color={job.departmentColor} />
            <JobStatusBadge status={job.status} />
          </span>
        }
        back={{ href: hiringPaths.jobs, label: "Job openings" }}
        actions={
          <>
            <LinkButton href={applicantsHref({ job: job.id })} variant="secondary">
              <Users aria-hidden="true" /> Applicants ({job.applicationCount})
            </LinkButton>
            {job.status === "open" ? (
              <LinkButton href={jobPath(job.slug)} target="_blank" variant="secondary">
                <ExternalLink aria-hidden="true" /> View on Careers
              </LinkButton>
            ) : null}
            {canPublish ? <JobStatusButtons job={menuJob} /> : null}
          </>
        }
      />
      <CreatedNotice show={query.saved === "created" || query.saved === "duplicated"} label={query.saved === "duplicated" ? "Draft copy" : "Job opening"} />
      {settings.jobApproval && job.status === "draft" ? <JobApprovalBar jobId={job.id} team={team} /> : null}
      <JobOpeningForm
        action={updateJobAction.bind(null, job.id)}
        initial={job}
        departments={departments}
        locations={locations}
        scoring={scoring}
        staff={staff}
        team={team}
        canPublish={canPublish}
      />
    </>
  );
}
