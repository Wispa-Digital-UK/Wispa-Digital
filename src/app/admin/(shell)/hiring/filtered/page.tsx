import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ApplicantWorkspace } from "@/components/admin/ats/ApplicantWorkspace";
import { FilterTabs } from "@/components/admin/FilterTabs";
import { FilteredCandidateCard } from "@/components/admin/screening/FilteredCandidateCard";
import { FilteredFilterBar } from "@/components/admin/screening/FilteredFilterBar";
import { ScreeningProgress } from "@/components/admin/screening/ScreeningProgress";
import { ScreeningSteps } from "@/components/admin/screening/ScreeningSteps";
import { ShortlistBar } from "@/components/admin/screening/ShortlistBar";
import { SectionTabs } from "@/components/admin/shell/SectionTabs";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/LinkButton";
import { Pagination } from "@/components/ui/Pagination";
import { filteredViews } from "@/config/screening";
import { filteredHref, hiringPaths } from "@/lib/hiring-links";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { singleParams } from "@/lib/url";
import { parsePage } from "@/lib/utils";
import { filteredFiltersSchema } from "@/lib/validations/screening";
import { listJobOptions } from "@/services/careers";
import { listDepartmentFilterOptions } from "@/services/departments";
import { getScreeningHealth, listFilteredCandidates, listScreeningProgress } from "@/services/filtered-candidates";
import { FILTERED_VIEWS } from "@/types/models/screening";

export const metadata: Metadata = { title: "Filtered Candidates" };

/** "Check now" reads and sends CVs while the page waits. */
export const maxDuration = 120;

/** Everyone by what their score suggests, and how far the checks are. A view, not a stage. */
export default async function FilteredCandidatesPage({ searchParams }: PageProps<"/admin/hiring/filtered">) {
  const actor = await requirePermission("applicants:view");
  const params = singleParams(await searchParams);
  const filters = filteredFiltersSchema.parse(params);
  const page = parsePage(params.page);
  const [list, progress, health, jobs, departments] = await Promise.all([
    listFilteredCandidates(actor, filters, page),
    listScreeningProgress(actor),
    getScreeningHealth(actor),
    listJobOptions(actor),
    listDepartmentFilterOptions(),
  ]);
  const { view, ...rest } = filters;
  const canEdit = can(actor, "applicants:edit");
  const canSchedule = can(actor, "interviews:create");
  const filtered = Object.values(rest).some((value) => value !== undefined);

  return (
    <>
      <SectionTabs section="hiring" current={hiringPaths.filtered} />
      <AdminPageHeader
        title="Filtered Candidates"
        titleClassName="bg-linear-to-b from-ink-950 to-ink-500 bg-clip-text text-transparent"
        description="CVs are read and scored for you, best first. Each has a suggestion; you decide. Nobody is moved or rejected by a score."
      />
      <ApplicantWorkspace applications={list.items} actorId={actor.userId} canDeleteAnyNote={actor.role === "admin"}>
        <div className="grid gap-5">
          {progress.length ? (
            <>
              <ScreeningProgress jobs={progress} health={health} canRun={can(actor, "jobs:edit")} />
              <FilteredFilterBar filters={filters} departments={departments} jobs={jobs} resetHref={filteredHref({ view })} />
              {canEdit ? <ShortlistBar key={list.items.map((candidate) => `${candidate.id}${candidate.status}`).join()} people={list.items} /> : null}
              <section aria-label="Candidates" className="overflow-hidden rounded-3xl bg-card shadow-soft ring-1 ring-line motion-safe:animate-rise">
                <FilterTabs
                  label="Candidates by screening result"
                  tabs={FILTERED_VIEWS.map((value) => ({
                    label: `${filteredViews[value].label} (${list.counts[value].toLocaleString("en-GB")})`,
                    href: filteredHref({ ...rest, view: value }),
                    active: value === view,
                  }))}
                />
                <p className="border-b border-line px-5 py-3 text-[13px] text-ink-500">{filteredViews[view].hint}</p>
                {list.items.length ? (
                  <ul className="divide-y divide-line">
                    {list.items.map((candidate) => (
                      <FilteredCandidateCard key={candidate.id} candidate={candidate} openHref={filteredHref({ ...filters, page, open: candidate.id })} canEdit={canEdit} canSchedule={canSchedule} />
                    ))}
                  </ul>
                ) : filtered ? (
                  <EmptyState
                    title="No candidates match"
                    description="Try another tab, or reset the filters."
                    action={
                      <LinkButton href={filteredHref({ view })} variant="secondary" size="sm">
                        Reset filters
                      </LinkButton>
                    }
                  />
                ) : (
                  <EmptyState
                    title="Nobody here"
                    description={filteredViews[view].empty}
                    action={
                      view === "all" ? undefined : (
                        <LinkButton href={filteredHref({ view: "all" })} variant="secondary" size="sm">
                          See every CV
                        </LinkButton>
                      )
                    }
                  />
                )}
                <Pagination page={list.page} pageSize={list.pageSize} total={list.total} hrefFor={(next) => filteredHref({ ...filters, page: next })} />
              </section>
            </>
          ) : (
            <ScreeningSteps />
          )}
        </div>
      </ApplicantWorkspace>
    </>
  );
}
