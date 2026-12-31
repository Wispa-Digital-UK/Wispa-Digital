import { Columns3, Rows3 } from "lucide-react";
import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ApplicantsTable } from "@/components/admin/ats/ApplicantsTable";
import { ApplicantWorkspace } from "@/components/admin/ats/ApplicantWorkspace";
import { AtsTabs } from "@/components/admin/ats/AtsTabs";
import { ApplicantBulkBar } from "@/components/admin/hiring/ApplicantBulkBar";
import { ApplicantFilterBar } from "@/components/admin/hiring/ApplicantFilterBar";
import { ViewToggle } from "@/components/admin/hiring/ViewToggle";
import { SectionTabs } from "@/components/admin/shell/SectionTabs";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { atsStages } from "@/config/ats";
import { applicantsHref, hiringPaths, pipelineHref } from "@/lib/hiring-links";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { singleParams } from "@/lib/url";
import { parsePage } from "@/lib/utils";
import { applicantFiltersSchema } from "@/lib/validations/hiring";
import { countApplicationsByStatus, listApplications, listApplicationYears } from "@/services/applicants";
import { listJobOptions } from "@/services/careers";
import { listDepartmentFilterOptions } from "@/services/departments";
import { APPLICATION_STATUSES, type ApplicationStatus } from "@/types/models/inbox";

export const metadata: Metadata = { title: "Applicants" };

export default async function ApplicantsPage({ searchParams }: PageProps<"/admin/hiring/applicants">) {
  const actor = await requirePermission("applicants:view");
  const params = singleParams(await searchParams);
  const filters = applicantFiltersSchema.parse(params);
  const page = parsePage(params.page);
  const sort = filters.sort ?? "match";

  const [counts, list, jobs, departments, years] = await Promise.all([
    countApplicationsByStatus(actor, filters),
    // The best scores come first, unless another order was picked.
    listApplications(actor, { ...filters, sort }, page),
    listJobOptions(actor),
    listDepartmentFilterOptions(),
    listApplicationYears(actor),
  ]);

  const { status, ...rest } = filters;
  // The board shows the people being worked on, so it leaves out what looks further back.
  const board = { ...rest, archived: undefined, year: undefined, skill: undefined };
  const openHref = Object.fromEntries(list.items.map((application) => [application.id, applicantsHref({ ...filters, page, open: application.id })]));
  const tabHrefs = {
    all: applicantsHref(rest),
    ...Object.fromEntries(APPLICATION_STATUSES.map((value) => [value, applicantsHref({ ...rest, status: value })])),
  } as Record<ApplicationStatus | "all", string>;
  const filtered = Boolean(filters.q || filters.department || filters.job || filters.from || filters.to || filters.rating || filters.late || filters.year || filters.skill || filters.archived);
  const canDecide = can(actor, "applicants:decide");

  return (
    <>
      <SectionTabs section="hiring" current={hiringPaths.applicants} />
      <AdminPageHeader
        title="Applicants"
        titleClassName="bg-linear-to-b from-ink-950 to-ink-500 bg-clip-text text-transparent"
        description="Everyone who applied, across every job. Tick applicants to move or archive several at once."
        actions={<ViewToggle
            label="Applicant view"
            current="table"
            options={[
              { value: "table", label: "Table", href: applicantsHref(filters), icon: Rows3 },
              { value: "board", label: "Board", href: pipelineHref(board), icon: Columns3 },
            ]}
          />}
      />

      <ApplicantWorkspace applications={list.items} actorId={actor.userId} canDeleteAnyNote={actor.role === "admin"}>
        <div className="grid gap-5">
          <div className="motion-safe:animate-rise">
            <AtsTabs status={status} counts={counts} hrefs={tabHrefs} />
          </div>
          <ApplicantFilterBar action={hiringPaths.applicants} filters={filters} departments={departments} jobs={jobs} years={years} resetHref={applicantsHref(status ? { status } : {})} />
          {/* Fresh for each list, so nobody ticked before a filter is still picked once they are out of sight. */}
          <ApplicantBulkBar key={list.items.map((application) => application.id).join()} people={list.items} canDecide={canDecide} archived={filters.archived} />
          <section aria-label="Applicants" className="overflow-hidden rounded-3xl bg-card shadow-soft ring-1 ring-line motion-safe:animate-rise motion-safe:[animation-delay:80ms]">
            <ApplicantsTable
              applications={list.items}
              openHref={openHref}
              matchSort={{
                href: applicantsHref({ ...filters, sort: sort === "match" ? "match-low" : undefined }),
                direction: sort === "newest" ? undefined : sort === "match" ? "descending" : "ascending",
              }}
              selectable
              canArchive={canDecide}
              title={
                status ? (
                  <>
                    <span className={`size-2 rounded-full ${atsStages[status].dot}`} aria-hidden="true" />
                    {atsStages[status].label}
                    <span className="text-xs font-normal text-ink-500">· {atsStages[status].hint}</span>
                  </>
                ) : (
                  "All applicants"
                )
              }
              serverPage={{ total: list.total, offset: (list.page - 1) * list.pageSize }}
              footer={<Pagination page={list.page} pageSize={list.pageSize} total={list.total} hrefFor={(next) => applicantsHref({ ...filters, page: next })} />}
              empty={
                filtered || status ? (
                  <EmptyState title="No applicants match" description="Try another stage, or reset the filters." />
                ) : (
                  <EmptyState title="No applicants yet" description="Applications sent from the Careers page appear here, ready to move through each stage." />
                )
              }
            />
          </section>
        </div>
      </ApplicantWorkspace>
    </>
  );
}
