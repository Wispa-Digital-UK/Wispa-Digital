import { FileText, Star, ThumbsUp } from "lucide-react";
import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { DataTable, RecordCell, TableActions } from "@/components/admin/data-table";
import { ApplicantFilterBar } from "@/components/admin/hiring/ApplicantFilterBar";
import { CandidateEmailDialog } from "@/components/admin/hiring/CandidateEmailDialog";
import { DepartmentChip } from "@/components/admin/hiring/DepartmentChip";
import { HiringProgressSelect } from "@/components/admin/hiring/HiringProgressSelect";
import { SectionTabs } from "@/components/admin/shell/SectionTabs";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { LocalTime } from "@/components/ui/LocalTime";
import { hiringProgressSteps } from "@/config/hiring";
import { canSendEmail } from "@/lib/email";
import { applicantHref, hiringPaths } from "@/lib/hiring-links";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { initials } from "@/lib/text";
import { singleParams } from "@/lib/url";
import { applicantFiltersSchema } from "@/lib/validations/hiring";
import { listSelected } from "@/services/applicants";
import { listJobOptions } from "@/services/careers";
import { listDepartmentFilterOptions } from "@/services/departments";

export const metadata: Metadata = { title: "Selected" };

export default async function SelectedPage({ searchParams }: PageProps<"/admin/hiring/selected">) {
  const actor = await requirePermission("applicants:view");
  const filters = { ...applicantFiltersSchema.parse(singleParams(await searchParams)), status: undefined };
  const [candidates, jobs, departments] = await Promise.all([listSelected(actor, filters), listJobOptions(actor), listDepartmentFilterOptions()]);
  const canDecide = can(actor, "applicants:decide");
  const emailReady = canSendEmail();
  const hired = candidates.filter((candidate) => candidate.hiringProgress === "hired").length;
  const offersOut = candidates.filter((candidate) => candidate.hiringProgress === "offer_sent").length;

  return (
    <>
      <SectionTabs section="hiring" current={hiringPaths.selected} />
      <AdminPageHeader
        title="Selected"
        titleClassName="bg-linear-to-b from-ink-950 to-ink-500 bg-clip-text text-transparent"
        description="Decided candidates on their way to starting: the offer, their answer and the day they join."
        stats={[
          { label: "selected", value: candidates.length },
          { label: "offers out", value: offersOut, tone: offersOut ? "accent" : "neutral" },
          { label: "hired", value: hired, tone: hired ? "success" : "neutral" },
        ]}
      />
      <div className="grid gap-5">
        <ApplicantFilterBar action={hiringPaths.selected} filters={filters} departments={departments} jobs={jobs} resetHref={hiringPaths.selected} />
        <section aria-label="Selected candidates" className="overflow-hidden rounded-3xl bg-card shadow-soft ring-1 ring-line motion-safe:animate-rise">
          <DataTable
            caption="Selected candidates"
            title="Selected"
            rows={candidates}
            rowKey={(candidate) => candidate.id}
            searchText={(candidate) => `${candidate.name} ${candidate.email} ${candidate.jobTitle}`}
            empty={<EmptyState title="No one is selected yet" description="Select a candidate from their profile once the interviews are done." />}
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
                key: "feedback",
                header: "Feedback",
                hideBelow: "lg",
                sortValue: (candidate) => candidate.feedbackRating,
                cell: (candidate) =>
                  candidate.feedbackCount ? (
                    <span className="flex flex-wrap items-center gap-3 text-xs text-ink-600">
                      <span className="inline-flex items-center gap-1 font-medium text-sun-700">
                        <Star className="size-3 fill-current" aria-hidden="true" /> {candidate.feedbackRating}
                        <span className="sr-only">average rating</span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <ThumbsUp className="size-3" aria-hidden="true" /> {candidate.hireVotes} of {candidate.feedbackCount} say hire
                      </span>
                      {candidate.documentCount ? (
                        <span className="inline-flex items-center gap-1">
                          <FileText className="size-3" aria-hidden="true" /> {candidate.documentCount}
                          <span className="sr-only">documents</span>
                        </span>
                      ) : null}
                    </span>
                  ) : (
                    <span className="text-xs text-ink-400">No feedback</span>
                  ),
              },
              {
                key: "offer",
                header: "Offer email",
                hideBelow: "lg",
                sortValue: (candidate) => candidate.offerEmail?.at ?? null,
                cell: (candidate) =>
                  candidate.offerEmail ? (
                    <span className="grid gap-1 text-xs text-ink-500">
                      <Badge tone={candidate.offerEmail.status === "sent" ? "success" : "danger"}>{candidate.offerEmail.status === "sent" ? "Sent" : "Failed"}</Badge>
                      <LocalTime value={candidate.offerEmail.at} format="relative" />
                    </span>
                  ) : (
                    <span className="text-xs text-ink-400">Not sent</span>
                  ),
              },
              {
                key: "progress",
                header: "Progress",
                sortValue: (candidate) => candidate.hiringProgress,
                cell: (candidate) =>
                  canDecide ? (
                    <HiringProgressSelect applicationId={candidate.id} progress={candidate.hiringProgress} />
                  ) : (
                    <Badge tone={hiringProgressSteps[candidate.hiringProgress ?? "selected"].tone}>{hiringProgressSteps[candidate.hiringProgress ?? "selected"].label}</Badge>
                  ),
              },
            ]}
            actions={(candidate) =>
              canDecide ? (
                <TableActions label={candidate.name}>
                  <CandidateEmailDialog
                    applicationId={candidate.id}
                    name={candidate.name}
                    email={candidate.email}
                    jobTitle={candidate.jobTitle}
                    template="offer"
                    label="Offer email"
                    variant={candidate.offerEmail?.status === "sent" ? "ghost" : "secondary"}
                    emailReady={emailReady}
                  />
                </TableActions>
              ) : null
            }
          />
        </section>
        <p className="text-xs text-ink-500">Sending the offer email moves a candidate to “Offer sent”. Share the offer letter itself from Documents.</p>
      </div>
    </>
  );
}
