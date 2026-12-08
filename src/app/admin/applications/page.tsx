import type { Metadata } from "next";
import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { FilterTabs } from "@/components/admin/FilterTabs";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { Table, TD, TH, THead, TR } from "@/components/ui/Table";
import { requirePermission } from "@/lib/session";
import { idSchema } from "@/lib/validations/common";
import { firstParam, formatDateTime, parsePage } from "@/lib/utils";
import type { ApplicationStatus } from "@/models/inbox";
import { listApplications, listJobOptions } from "@/services/careers";

export const metadata: Metadata = { title: "Applications" };

export default async function ApplicationsPage({ searchParams }: PageProps<"/admin/applications">) {
  const actor = await requirePermission("inbox:manage");
  const params = await searchParams;
  const rawStatus = firstParam(params.status);
  const status: ApplicationStatus | undefined = rawStatus === "new" || rawStatus === "reviewed" ? rawStatus : undefined;
  const rawJob = firstParam(params.job);
  const jobId = rawJob && idSchema.safeParse(rawJob).success ? rawJob : undefined;
  const page = parsePage(params.page);
  const [result, jobs] = await Promise.all([listApplications(actor, { page, status, jobId }), listJobOptions(actor)]);
  const jobTitle = jobId ? jobs.find((job) => job.id === jobId)?.label : undefined;

  const href = (next: { status?: string; page?: number }) => {
    const query = new URLSearchParams();
    if (next.status) query.set("status", next.status);
    if (jobId) query.set("job", jobId);
    if (next.page && next.page > 1) query.set("page", String(next.page));
    const qs = query.toString();
    return `/admin/applications${qs ? `?${qs}` : ""}`;
  };

  return (
    <>
      <AdminPageHeader
        title="Applications"
        description={
          jobTitle ? (
            <>
              Showing applications for <strong>{jobTitle}</strong>.{" "}
              <Link href="/admin/applications" className="text-accent-700 hover:underline">
                Show all
              </Link>
            </>
          ) : (
            "Job applications submitted through the Careers page."
          )
        }
      />
      <Card>
        <FilterTabs
          label="Filter applications"
          tabs={[
            { label: "All", href: href({}), active: !status },
            { label: "New", href: href({ status: "new" }), active: status === "new" },
            { label: "Reviewed", href: href({ status: "reviewed" }), active: status === "reviewed" },
          ]}
        />
        {result.items.length === 0 ? (
          <EmptyState title="No applications" description="Applications from the Careers page will appear here." />
        ) : (
          <>
            <Table>
              <THead>
                <tr>
                  <TH>Applicant</TH>
                  <TH>Role</TH>
                  <TH>CV</TH>
                  <TH>Status</TH>
                  <TH>Received</TH>
                </tr>
              </THead>
              <tbody>
                {result.items.map((application) => (
                  <TR key={application.id}>
                    <TD>
                      <Link
                        href={`/admin/applications/${application.id}`}
                        className={application.status === "new" ? "font-semibold text-ink-950 hover:text-accent-700" : "text-ink-800 hover:text-accent-700"}
                      >
                        {application.name}
                      </Link>
                      <p className="text-xs text-ink-500">{application.email}</p>
                    </TD>
                    <TD className="text-ink-700">{application.jobTitle}</TD>
                    <TD className="text-ink-600">{application.cvPath ? "Attached" : "—"}</TD>
                    <TD>
                      <StatusBadge status={application.status} />
                    </TD>
                    <TD className="whitespace-nowrap text-ink-500">{formatDateTime(application.createdAt)}</TD>
                  </TR>
                ))}
              </tbody>
            </Table>
            <Pagination page={result.page} pageSize={result.pageSize} total={result.total} hrefFor={(p) => href({ status, page: p })} />
          </>
        )}
      </Card>
    </>
  );
}
