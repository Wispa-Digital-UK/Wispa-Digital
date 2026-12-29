import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { CompareTable } from "@/components/admin/reports/CompareTable";
import { SectionTabs } from "@/components/admin/shell/SectionTabs";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/LinkButton";
import { filteredHref, hiringPaths } from "@/lib/hiring-links";
import { requirePermission } from "@/lib/session";
import { singleParams } from "@/lib/url";
import { compareIdsSchema } from "@/lib/validations/scoring";
import { getComparison } from "@/services/hiring-reports";

export const metadata: Metadata = { title: "Compare candidates" };

export default async function ComparePage({ searchParams }: PageProps<"/admin/hiring/compare">) {
  const actor = await requirePermission("applicants:view");
  const comparison = await getComparison(actor, compareIdsSchema.parse(singleParams(await searchParams).ids));
  return (
    <>
      <SectionTabs section="hiring" current={hiringPaths.filtered} />
      <AdminPageHeader
        title="Compare candidates"
        description={comparison ? comparison.jobTitle : undefined}
        back={{ href: filteredHref(), label: "Filtered Candidates" }}
      />
      <section aria-label="Comparison" className="overflow-hidden rounded-3xl bg-card shadow-soft ring-1 ring-line">
        {comparison ? (
          <CompareTable comparison={comparison} />
        ) : (
          <EmptyState
            title="These candidates can’t be compared"
            description="Tick 2 to 4 people who applied for the same job and have a score from its scoring setup."
            action={<LinkButton href={filteredHref({ view: "all" })}>Pick candidates</LinkButton>}
          />
        )}
      </section>
    </>
  );
}
