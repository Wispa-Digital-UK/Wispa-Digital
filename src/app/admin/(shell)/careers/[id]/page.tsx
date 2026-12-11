import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { CreatedNotice } from "@/components/admin/CreatedNotice";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { JobOpeningForm } from "@/components/forms/JobOpeningForm";
import { LinkButton } from "@/components/ui/LinkButton";
import { jobApplyPath } from "@/lib/content-paths";
import { requirePermission } from "@/lib/session";
import { idSchema } from "@/lib/validations/common";
import { getJob } from "@/services/careers";
import { updateJobAction } from "../actions";

export const metadata: Metadata = { title: "Edit job opening" };

export default async function EditJobPage({ params, searchParams }: PageProps<"/admin/careers/[id]">) {
  const actor = await requirePermission("careers:manage");
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!idSchema.safeParse(id).success) notFound();
  const job = await getJob(actor, id);
  if (!job) notFound();

  return (
    <>
      <AdminPageHeader
        title={job.title}
        description={<StatusBadge status={job.isOpen ? "open" : "closed"} />}
        back={{ href: "/admin/careers", label: "Job openings" }}
        actions={
          <>
            <LinkButton href={`/admin/applications?job=${job.id}`} variant="secondary">
              Applications ({job.applicationCount})
            </LinkButton>
            {job.isOpen ? (
              <LinkButton href={jobApplyPath(job.slug)} target="_blank" variant="secondary">
                <ExternalLink aria-hidden="true" /> View on site
              </LinkButton>
            ) : null}
          </>
        }
      />
      <CreatedNotice show={query.saved === "created"} label="Job opening" />
      <JobOpeningForm action={updateJobAction.bind(null, job.id)} initial={job} />
    </>
  );
}
