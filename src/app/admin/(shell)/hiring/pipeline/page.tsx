import { Columns3, Rows3 } from "lucide-react";
import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ApplicantWorkspace } from "@/components/admin/ats/ApplicantWorkspace";
import { AtsBoard } from "@/components/admin/ats/AtsBoard";
import { ApplicantFilterBar } from "@/components/admin/hiring/ApplicantFilterBar";
import { ViewToggle } from "@/components/admin/hiring/ViewToggle";
import { SectionTabs } from "@/components/admin/shell/SectionTabs";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatShortDate } from "@/lib/dates";
import { applicantsHref, hiringPaths, pipelineHref, workspaceHref } from "@/lib/hiring-links";
import { requirePermission } from "@/lib/session";
import { singleParams } from "@/lib/url";
import { applicantFiltersSchema } from "@/lib/validations/hiring";
import { countApplicationsByStatus, listApplicationBoard } from "@/services/applicants";
import { listJobOptions } from "@/services/careers";
import { listDepartmentFilterOptions } from "@/services/departments";
import { APPLICATION_STATUSES, type ApplicationStatus } from "@/types/models/inbox";

export const metadata: Metadata = { title: "Hiring pipeline" };

export default async function HiringPipelinePage({ searchParams }: PageProps<"/admin/hiring/pipeline">) {
  const actor = await requirePermission("applicants:view");
  // The board shows every stage, so a stage in the address is ignored.
  const filters = { ...applicantFiltersSchema.parse(singleParams(await searchParams)), status: undefined };
  const [board, counts, jobs, departments] = await Promise.all([
    listApplicationBoard(actor, filters),
    countApplicationsByStatus(actor, filters),
    listJobOptions(actor),
    listDepartmentFilterOptions(),
  ]);
  const shown = APPLICATION_STATUSES.flatMap((status) => board[status]);
  const openHref = Object.fromEntries(shown.map((application) => [application.id, pipelineHref({ ...filters, open: application.id })]));
  const received = Object.fromEntries(shown.map((application) => [application.id, formatShortDate(application.createdAt)]));
  const workspaces: Partial<Record<ApplicationStatus, string>> = { shortlisted: hiringPaths.shortlisted, selected: hiringPaths.selected, rejected: hiringPaths.rejected };
  const stageHref = Object.fromEntries(
    APPLICATION_STATUSES.map((status) => [status, workspaces[status] ? workspaceHref(workspaces[status], filters) : applicantsHref({ ...filters, status })]),
  ) as Record<ApplicationStatus, string>;

  return (
    <>
      <SectionTabs section="hiring" current={hiringPaths.pipeline} />
      <AdminPageHeader
        title="Pipeline"
        titleClassName="bg-linear-to-b from-ink-950 to-ink-500 bg-clip-text text-transparent"
        description="Every applicant by stage. Drag a card to move it, or open it and pick the stage (keyboard friendly)."
        actions={<ViewToggle
            label="Applicant view"
            current="board"
            options={[
              { value: "table", label: "Table", href: applicantsHref(filters), icon: Rows3 },
              { value: "board", label: "Board", href: pipelineHref(filters), icon: Columns3 },
            ]}
          />}
      />
      <ApplicantWorkspace applications={shown} actorId={actor.userId} canDeleteAnyNote={actor.role === "admin"}>
        <div className="grid grid-cols-1 gap-5">
          <ApplicantFilterBar action={hiringPaths.pipeline} filters={filters} departments={departments} jobs={jobs} resetHref={hiringPaths.pipeline} />
          {counts.all === 0 ? (
            <div className="rounded-3xl bg-card shadow-soft ring-1 ring-line">
              <EmptyState title="No applicants here" description="Applications from the Careers page appear on this board, ready to move through each stage." />
            </div>
          ) : (
            <div className="motion-safe:animate-rise">
              <AtsBoard board={board} counts={counts} openHref={openHref} received={received} stageHref={stageHref} />
            </div>
          )}
        </div>
      </ApplicantWorkspace>
    </>
  );
}
