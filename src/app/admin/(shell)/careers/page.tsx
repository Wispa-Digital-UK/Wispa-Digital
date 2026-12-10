import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ActionButton, FlagToggle, MoveButtons } from "@/components/admin/row-actions";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/LinkButton";
import { Card } from "@/components/ui/card";
import { Table, TD, TH, THead, TR } from "@/components/ui/table";
import { employmentTypes, labelFor, workModes } from "@/config/options";
import { requirePermission } from "@/lib/session";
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
      <Card>
        {jobs.length === 0 ? (
          <EmptyState title="No job openings" description="When you're hiring, add a role here." action={<LinkButton href="/admin/careers/new">Add an opening</LinkButton>} />
        ) : (
          <Table>
            <THead>
              <tr>
                <TH className="w-20">Order</TH>
                <TH>Role</TH>
                <TH>Open</TH>
                <TH>Closes</TH>
                <TH>Applications</TH>
                <TH className="text-right">Actions</TH>
              </tr>
            </THead>
            <tbody>
              {jobs.map((job, index) => (
                <TR key={job.id}>
                  <TD>
                    <MoveButtons label={job.title} action={moveJobAction.bind(null, job.id)} isFirst={index === 0} isLast={index === jobs.length - 1} />
                  </TD>
                  <TD>
                    <Link href={`/admin/careers/${job.id}`} className="font-medium text-ink-950 hover:text-accent-700">
                      {job.title}
                    </Link>
                    <p className="text-xs text-ink-500">
                      {job.department} · {job.location} · {labelFor(employmentTypes, job.employmentType)} · {labelFor(workModes, job.workMode)}
                    </p>
                  </TD>
                  <TD>
                    <FlagToggle checked={job.isOpen} label={`Open: ${job.title}`} action={setJobOpenAction.bind(null, job.id)} />
                  </TD>
                  <TD className="text-ink-600">{job.closesAt ? formatDate(job.closesAt) : "—"}</TD>
                  <TD>
                    <Link href={`/admin/applications?job=${job.id}`} className="text-accent-700 hover:underline">
                      {job.applicationCount}
                    </Link>
                  </TD>
                  <TD>
                    <div className="flex justify-end gap-2">
                      <LinkButton href={`/admin/careers/${job.id}`} variant="secondary" size="sm">
                        Edit
                      </LinkButton>
                      <ActionButton
                        action={deleteJobAction.bind(null, job.id)}
                        variant="ghost"
                        ariaLabel={`Delete ${job.title}`}
                        confirm={{ title: "Delete this job opening?", body: <><strong>{job.title}</strong> will be removed. Existing applications are kept.</> }}
                      >
                        Delete
                      </ActionButton>
                    </div>
                  </TD>
                </TR>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </>
  );
}
