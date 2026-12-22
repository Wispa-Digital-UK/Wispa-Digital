import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { FilterTabs } from "@/components/admin/FilterTabs";
import { DeliverableTable } from "@/components/admin/projects/DeliverableTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { Card } from "@/components/ui/card";
import { staffDeliverableLabels } from "@/config/projects";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { listHref, singleParams } from "@/lib/url";
import { parsePage } from "@/lib/utils";
import { countDeliverables, listDeliverables } from "@/services/project-files";
import { DELIVERABLE_STATUSES, type DeliverableStatus } from "@/types/models/portal";

export const metadata: Metadata = { title: "Deliverables" };

/** Deliverables across every project, what waits on the team first. Each is added and edited on its project. */
export default async function DeliverablesPage({ searchParams }: PageProps<"/admin/deliverables">) {
  const actor = await requirePermission("deliverables:view");
  const params = singleParams(await searchParams);
  const status = DELIVERABLE_STATUSES.find((value) => value === params.status);
  const page = parsePage(params.page);
  const [result, counts] = await Promise.all([listDeliverables(actor, status, page), countDeliverables(actor)]);
  const href = (next?: DeliverableStatus, p?: number) => listHref("/admin/deliverables", { status: next, page: p });

  return (
    <>
      <AdminPageHeader
        title="Deliverables"
        description="What clients sign off, across every project. Add them on a project's Files tab."
        stats={[
          { label: "changes requested", value: counts.changes_requested, tone: "warning" },
          { label: "waiting on clients", value: counts.awaiting_approval },
        ]}
      />
      <Card className="overflow-hidden">
        <DeliverableTable
          title="Deliverables"
          deliverables={result.items}
          showProject
          access={{ edit: can(actor, "deliverables:edit"), publish: can(actor, "deliverables:publish"), delete: can(actor, "deliverables:delete") }}
          serverPage={{ total: result.total, offset: (result.page - 1) * result.pageSize }}
          filters={
            <FilterTabs
              label="Filter deliverables by status"
              tabs={[
                { label: `All ${counts.all}`, href: href(), active: !status },
                ...DELIVERABLE_STATUSES.map((value) => ({ label: `${staffDeliverableLabels[value]} ${counts[value]}`, href: href(value), active: status === value })),
              ]}
            />
          }
          empty={<EmptyState title={status ? "None here" : "No deliverables yet"} description="Add deliverables on a project's Files tab." />}
          footer={<Pagination page={result.page} pageSize={result.pageSize} total={result.total} hrefFor={(p) => href(status, p)} />}
        />
      </Card>
    </>
  );
}
