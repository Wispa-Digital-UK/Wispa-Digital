import { CalendarPlus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { DataTable, RecordCell, TableActions } from "@/components/admin/data-table";
import { CandidateEmailDialog } from "@/components/admin/hiring/CandidateEmailDialog";
import { ApplicantFilterBar } from "@/components/admin/hiring/ApplicantFilterBar";
import { DepartmentChip } from "@/components/admin/hiring/DepartmentChip";
import { ApplicantStageProvider } from "@/components/admin/ats/ApplicantStageProvider";
import { RejectButton } from "@/components/admin/hiring/RejectButton";
import { SectionTabs } from "@/components/admin/shell/SectionTabs";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/LinkButton";
import { LocalTime } from "@/components/ui/LocalTime";
import { confirmationStatuses } from "@/config/hiring";
import { canSendEmail } from "@/lib/email";
import { applicantHref, hiringPaths, interviewHref, scheduleInterviewHref, workspaceHref } from "@/lib/hiring-links";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { initials, plural } from "@/lib/text";
import { singleParams } from "@/lib/url";
import { applicantFiltersSchema } from "@/lib/validations/hiring";
import { listShortlisted } from "@/services/applicants";
import { listJobOptions } from "@/services/careers";
import { listDepartmentFilterOptions } from "@/services/departments";

export const metadata: Metadata = { title: "Shortlisted" };

export default async function ShortlistedPage({ searchParams }: PageProps<"/admin/hiring/shortlisted">) {
  const actor = await requirePermission("applicants:view");
  const filters = { ...applicantFiltersSchema.parse(singleParams(await searchParams)), status: undefined };
  const [candidates, jobs, departments] = await Promise.all([listShortlisted(actor, filters), listJobOptions(actor), listDepartmentFilterOptions()]);
  const canSchedule = can(actor, "interviews:create");
  const canEmail = can(actor, "applicants:edit");
  const canDecide = can(actor, "applicants:decide");
  const emailReady = canSendEmail();
  const waiting = candidates.filter((candidate) => !candidate.nextInterview).length;

  return (
    <>
      <SectionTabs section="hiring" current={hiringPaths.shortlisted} />
      <AdminPageHeader
        title="Shortlisted"
        titleClassName="bg-linear-to-b from-ink-950 to-ink-500 bg-clip-text text-transparent"
        description="People worth a conversation, longest waiting first. Book their interview from here."
        stats={[
          { label: "shortlisted", value: candidates.length },
          { label: "without an interview", value: waiting, tone: waiting ? "warning" : "neutral" },
        ]}
      />
      <div className="grid gap-5">
        <ApplicantFilterBar action={hiringPaths.shortlisted} filters={filters} departments={departments} jobs={jobs} resetHref={hiringPaths.shortlisted} />
        <section aria-label="Shortlisted candidates" className="overflow-hidden rounded-3xl bg-card shadow-soft ring-1 ring-line motion-safe:animate-rise">
          <DataTable
            caption="Shortlisted candidates"
            title="Shortlisted"
            rows={candidates}
            rowKey={(candidate) => candidate.id}
            searchText={(candidate) => `${candidate.name} ${candidate.email} ${candidate.jobTitle}`}
            empty={<EmptyState title="No one is shortlisted" description="Shortlist applicants from the Applicants table or the pipeline." />}
            columns={[
              {
                key: "candidate",
                header: "Candidate",
                sortValue: (candidate) => candidate.name,
                cell: (candidate) => (
                  <RecordCell title={candidate.name} href={applicantHref(candidate.id)} subtitle={candidate.email} fallback={initials(candidate.name)} shape="circle" />
                ),
              },
              {
                key: "role",
                header: "Role",
                hideBelow: "md",
                sortValue: (candidate) => candidate.jobTitle,
                cell: (candidate) => (
                  <span className="grid gap-1 text-ink-700">
                    {candidate.jobTitle}
                    {candidate.departmentName ? <DepartmentChip name={candidate.departmentName} color={candidate.departmentColor ?? "slate"} /> : null}
                  </span>
                ),
              },
              {
                key: "since",
                header: "Shortlisted",
                hideBelow: "lg",
                cellClassName: "whitespace-nowrap text-ink-500",
                sortValue: (candidate) => candidate.shortlistedAt ?? candidate.createdAt,
                cell: (candidate) => <LocalTime value={candidate.shortlistedAt ?? candidate.createdAt} format="relative" />,
              },
              {
                key: "interview",
                header: "Interview",
                sortValue: (candidate) => candidate.nextInterview?.startsAt ?? null,
                cell: (candidate) =>
                  candidate.nextInterview ? (
                    <Link href={interviewHref(candidate.nextInterview.id)} className="grid gap-1 text-sm hover:underline">
                      <span className="text-ink-900">
                        Round {candidate.nextInterview.round} · <LocalTime value={candidate.nextInterview.startsAt} format="weekdayDateTime" withZone />
                      </span>
                      <Badge tone={confirmationStatuses[candidate.nextInterview.confirmation].tone}>{confirmationStatuses[candidate.nextInterview.confirmation].label}</Badge>
                    </Link>
                  ) : (
                    <span className="text-sm text-ink-500">
                      Not booked{candidate.completedInterviews ? ` · ${plural(candidate.completedInterviews, "round")} done` : ""}
                    </span>
                  ),
              },
            ]}
            actions={(candidate) => (
              <TableActions label={candidate.name}>
                {canSchedule ? (
                  <LinkButton href={scheduleInterviewHref(candidate.id)} size="sm" variant={candidate.nextInterview ? "secondary" : "primary"}>
                    <CalendarPlus aria-hidden="true" /> {candidate.nextInterview ? "Another round" : "Schedule interview"}
                  </LinkButton>
                ) : null}
                {canEmail ? (
                  <CandidateEmailDialog
                    applicationId={candidate.id}
                    name={candidate.name}
                    email={candidate.email}
                    jobTitle={candidate.jobTitle}
                    template="shortlisted"
                    label="Email"
                    variant="ghost"
                    emailReady={emailReady}
                  />
                ) : null}
                {canDecide ? (
                  <ApplicantStageProvider applicationId={candidate.id} name={candidate.name} status={candidate.status} suggestion={candidate.suggestion} changedAt={candidate.statusChangedAt}>
                    <RejectButton />
                  </ApplicantStageProvider>
                ) : null}
              </TableActions>
            )}
          />
        </section>
        <p className="text-xs text-ink-500">
          Looking for someone else? <Link href={workspaceHref(hiringPaths.applicants, filters)} className="text-accent-700 hover:underline">
            Search every applicant
          </Link>.
        </p>
      </div>
    </>
  );
}
