import { Download, Plus, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { FilterTabs } from "@/components/admin/FilterTabs";
import { ProposalsTable } from "@/components/admin/billing/ProposalsTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { Card } from "@/components/ui/card";
import { proposalStateLabels } from "@/config/billing";
import { formatPounds } from "@/lib/billing";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { buttonClasses } from "@/lib/ui-classes";
import { listHref, singleParams } from "@/lib/url";
import { parsePage } from "@/lib/utils";
import { proposalFiltersSchema } from "@/lib/validations/billing";
import { getProposalStats, listProposals } from "@/services/proposals";
import { PROPOSAL_STATES, type ProposalState } from "@/types/models/billing";

export const metadata: Metadata = { title: "Proposals" };

export default async function ProposalsPage({ searchParams }: PageProps<"/admin/proposals">) {
  const actor = await requirePermission("proposals:view");
  const params = singleParams(await searchParams);
  const filters = proposalFiltersSchema.parse(params);
  const page = parsePage(params.page);
  const [result, stats] = await Promise.all([listProposals(actor, { ...filters, page }), getProposalStats(actor)]);

  const href = (status?: ProposalState, p?: number) => listHref("/admin/proposals", { ...filters, status, page: p });
  const exportQuery = new URLSearchParams(Object.entries(filters).filter((entry): entry is [string, string] => Boolean(entry[1])));
  const canCreate = can(actor, "proposals:create");

  return (
    <>
      <AdminPageHeader
        title="Proposals"
        description={`Priced proposals for leads and clients, shared by a private link. ${formatPounds(stats.openValue)} waiting for an answer, ${formatPounds(stats.acceptedValue)} accepted.`}
        stats={[
          { label: "drafts", value: stats.counts.draft, tone: "neutral" },
          { label: "waiting", value: stats.counts.sent + stats.counts.viewed, tone: "accent" },
          { label: "accepted", value: stats.counts.accepted, tone: "success" },
        ]}
        actions={
          <>
            {can(actor, "proposals:export") && result.total > 0 ? (
              <a href={`/admin/proposals/export${exportQuery.size ? `?${exportQuery}` : ""}`} className={buttonClasses("secondary")} download>
                <Download aria-hidden="true" /> Export CSV
              </a>
            ) : null}
            {canCreate ? (
              <Link href="/admin/proposals/new" className={buttonClasses("primary")}>
                <Plus aria-hidden="true" /> New proposal
              </Link>
            ) : null}
          </>
        }
      />
      <Card className="overflow-hidden">
        <ProposalsTable
          title="Proposals"
          proposals={result.items}
          access={{ send: can(actor, "proposals:edit"), duplicate: canCreate, invoice: can(actor, "invoices:create") }}
          serverPage={{ total: result.total, offset: (result.page - 1) * result.pageSize }}
          filters={
            <>
              <FilterTabs
                label="Filter proposals by status"
                tabs={[
                  { label: "All", href: href(), active: !filters.status },
                  ...PROPOSAL_STATES.map((status) => ({
                    label: `${proposalStateLabels[status]} ${stats.counts[status] ? `(${stats.counts[status]})` : ""}`.trim(),
                    href: href(status),
                    active: filters.status === status,
                  })),
                ]}
              />
              <form action="/admin/proposals" className="flex flex-wrap gap-2 border-b border-line px-4 py-3 sm:px-5">
                {filters.status ? <input type="hidden" name="status" value={filters.status} /> : null}
                <div className="relative min-w-56 flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
                  <Input name="search" type="search" defaultValue={filters.search} placeholder="Search number, title or customer" aria-label="Search proposals" className="pl-9" />
                </div>
                <button type="submit" className={buttonClasses("secondary", "md")}>
                  Search
                </button>
              </form>
            </>
          }
          empty={
            <EmptyState
              title={filters.search || filters.status ? "No proposals match" : "No proposals yet"}
              description="Write one for a lead or client: add the work and prices, then send them the link to accept."
              action={
                canCreate ? (
                  <Link href="/admin/proposals/new" className={buttonClasses("secondary")}>
                    New proposal
                  </Link>
                ) : undefined
              }
            />
          }
          footer={<Pagination page={result.page} pageSize={result.pageSize} total={result.total} hrefFor={(p) => href(filters.status, p)} />}
        />
      </Card>
    </>
  );
}
