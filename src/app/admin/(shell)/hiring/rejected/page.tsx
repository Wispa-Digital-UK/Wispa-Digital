import { RotateCcw } from "lucide-react";
import type { Metadata } from "next";
import { reopenApplicantAction, retryCandidateEmailAction } from "@/app/admin/(shell)/hiring/applicants/actions";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { StageChip } from "@/components/admin/ats/StageChip";
import { DataTable, RecordCell, TableActions } from "@/components/admin/data-table";
import { ApplicantFilterBar } from "@/components/admin/hiring/ApplicantFilterBar";
import { CandidateEmailDialog } from "@/components/admin/hiring/CandidateEmailDialog";
import { ActionButton } from "@/components/admin/row-actions";
import { SectionTabs } from "@/components/admin/shell/SectionTabs";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { LocalTime } from "@/components/ui/LocalTime";
import { Pagination } from "@/components/ui/Pagination";
import { canSendEmail } from "@/lib/email";
import { applicantHref, hiringPaths, workspaceHref } from "@/lib/hiring-links";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { initials } from "@/lib/text";
import { singleParams } from "@/lib/url";
import { parsePage } from "@/lib/utils";
import { applicantFiltersSchema } from "@/lib/validations/hiring";
import { listRejected } from "@/services/applicants";
import { listJobOptions } from "@/services/careers";
import { listDepartmentFilterOptions } from "@/services/departments";

export const metadata: Metadata = { title: "Rejected" };

export default async function RejectedPage({ searchParams }: PageProps<"/admin/hiring/rejected">) {
  const actor = await requirePermission("applicants:view");
  const params = singleParams(await searchParams);
  const filters = { ...applicantFiltersSchema.parse(params), status: undefined };
  const page = parsePage(params.page);
  const [list, jobs, departments] = await Promise.all([listRejected(actor, filters, page), listJobOptions(actor), listDepartmentFilterOptions()]);
  const canDecide = can(actor, "applicants:decide");
  const canRetry = can(actor, "applicants:edit");
  const emailReady = canSendEmail();

  return (
    <>
      <SectionTabs section="hiring" current={hiringPaths.rejected} />
      <AdminPageHeader
        title="Rejected"
        titleClassName="bg-linear-to-b from-ink-950 to-ink-500 bg-clip-text text-transparent"
        description="Candidates turned down, newest first. A rejection email only goes when you send it, after reading it."
        stats={[{ label: "rejected", value: list.total }]}
      />
      <div className="grid gap-5">
        <ApplicantFilterBar action={hiringPaths.rejected} filters={filters} departments={departments} jobs={jobs} resetHref={hiringPaths.rejected} />
        <section aria-label="Rejected candidates" className="overflow-hidden rounded-3xl bg-card shadow-soft ring-1 ring-line motion-safe:animate-rise">
          <DataTable
            caption="Rejected candidates"
            title="Rejected"
            rows={list.items}
            rowKey={(candidate) => candidate.id}
            serverPage={{ total: list.total, offset: (list.page - 1) * list.pageSize }}
            footer={<Pagination page={list.page} pageSize={list.pageSize} total={list.total} hrefFor={(next) => workspaceHref(hiringPaths.rejected, { ...filters, page: next })} />}
            empty={<EmptyState title="No one has been rejected" description="Applicants you turn down are listed here, with the stage they reached." />}
            columns={[
              {
                key: "candidate",
                header: "Candidate",
                sortValue: (candidate) => candidate.name,
                cell: (candidate) => (
                  <RecordCell title={candidate.name} href={applicantHref(candidate.id)} subtitle={candidate.jobTitle} fallback={initials(candidate.name)} shape="circle" />
                ),
              },
              {
                key: "when",
                header: "Rejected",
                hideBelow: "md",
                cellClassName: "whitespace-nowrap text-ink-500",
                sortValue: (candidate) => candidate.rejectedAt,
                cell: (candidate) => (candidate.rejectedAt ? <LocalTime value={candidate.rejectedAt} format="date" /> : "—"),
              },
              {
                key: "reached",
                header: "Reached",
                hideBelow: "lg",
                sortValue: (candidate) => candidate.rejectedFrom,
                cell: (candidate) => (candidate.rejectedFrom ? <StageChip status={candidate.rejectedFrom} /> : <span className="text-ink-400">—</span>),
              },
              {
                key: "reason",
                header: "Internal reason",
                hideBelow: "lg",
                cellClassName: "max-w-72 text-sm text-ink-600",
                cell: (candidate) => (candidate.rejectionReason ? <span className="line-clamp-2">{candidate.rejectionReason}</span> : <span className="text-ink-400">—</span>),
              },
              {
                key: "email",
                header: "Email",
                sortValue: (candidate) => candidate.rejectionEmailStatus,
                cell: (candidate) =>
                  candidate.rejectionEmailStatus ? (
                    <span className="grid gap-1 text-xs text-ink-500">
                      <Badge tone={candidate.rejectionEmailStatus === "sent" ? "success" : "danger"}>{candidate.rejectionEmailStatus === "sent" ? "Sent" : "Failed"}</Badge>
                      {candidate.rejectionEmailedAt ? <LocalTime value={candidate.rejectionEmailedAt} format="relative" /> : null}
                    </span>
                  ) : (
                    <Badge tone="neutral">Not sent</Badge>
                  ),
              },
            ]}
            actions={(candidate) => (
              <TableActions label={candidate.name}>
                {canDecide && candidate.rejectionEmailStatus !== "sent" ? (
                  candidate.rejectionEmailStatus === "failed" && candidate.rejectionEmailId && canRetry ? (
                    <ActionButton action={retryCandidateEmailAction.bind(null, candidate.rejectionEmailId)} variant="secondary">
                      Retry email
                    </ActionButton>
                  ) : (
                    <CandidateEmailDialog
                      applicationId={candidate.id}
                      name={candidate.name}
                      email={candidate.email}
                      jobTitle={candidate.jobTitle}
                      template="rejection"
                      label="Rejection email"
                      emailReady={emailReady}
                    />
                  )
                ) : null}
                {canDecide ? (
                  <ActionButton
                    action={reopenApplicantAction.bind(null, candidate.id)}
                    variant="ghost"
                    confirm={{
                      title: `Reopen ${candidate.name}?`,
                      body: `They go back to ${candidate.rejectedFrom ? "the stage they had reached" : "New"}. The rejection and its reason are cleared (the history keeps them).`,
                      confirmLabel: "Reopen",
                    }}
                  >
                    <RotateCcw aria-hidden="true" /> Reopen
                  </ActionButton>
                ) : null}
              </TableActions>
            )}
          />
        </section>
      </div>
    </>
  );
}
