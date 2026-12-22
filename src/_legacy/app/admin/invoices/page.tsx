import { Download, Plus, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { FilterTabs } from "@/components/admin/FilterTabs";
import { InvoicesTable } from "@/components/admin/billing/InvoicesTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { Card } from "@/components/ui/card";
import { invoiceStateLabels } from "@/config/billing";
import { formatPounds } from "@/lib/billing";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { buttonClasses } from "@/lib/ui-classes";
import { listHref, singleParams } from "@/lib/url";
import { parsePage } from "@/lib/utils";
import { invoiceFiltersSchema } from "@/lib/validations/billing";
import { getRevenueStats, listInvoices } from "@/services/invoices";
import { INVOICE_STATES, type InvoiceState } from "@/types/models/billing";

export const metadata: Metadata = { title: "Invoices and payments" };

export default async function InvoicesPage({ searchParams }: PageProps<"/admin/invoices">) {
  const actor = await requirePermission("invoices:view");
  const params = singleParams(await searchParams);
  const filters = invoiceFiltersSchema.parse(params);
  const page = parsePage(params.page);
  const [result, stats] = await Promise.all([listInvoices(actor, { ...filters, page }), getRevenueStats(actor)]);

  const href = (status?: InvoiceState, p?: number) => listHref("/admin/invoices", { ...filters, status, page: p });
  const exportQuery = new URLSearchParams(Object.entries(filters).filter((entry): entry is [string, string] => Boolean(entry[1])));
  const canCreate = can(actor, "invoices:create");

  return (
    <>
      <AdminPageHeader
        title="Invoices and payments"
        description={`${formatPounds(stats.paidThisMonth)} received this month. ${formatPounds(stats.outstanding)} still owed, ${formatPounds(stats.overdueValue)} of it overdue.`}
        stats={[
          { label: "overdue", value: stats.overdueCount, tone: stats.overdueCount ? "danger" : "neutral" },
          { label: "drafts", value: stats.draftCount, tone: "neutral" },
        ]}
        actions={
          <>
            {can(actor, "invoices:export") && result.total > 0 ? (
              <a href={`/admin/invoices/export${exportQuery.size ? `?${exportQuery}` : ""}`} className={buttonClasses("secondary")} download>
                <Download aria-hidden="true" /> Export CSV
              </a>
            ) : null}
            {canCreate ? (
              <Link href="/admin/invoices/new" className={buttonClasses("primary")}>
                <Plus aria-hidden="true" /> New invoice
              </Link>
            ) : null}
          </>
        }
      />
      <Card className="overflow-hidden">
        <InvoicesTable
          title="Invoices"
          invoices={result.items}
          access={{ send: can(actor, "invoices:edit"), markPaid: can(actor, "invoices:edit") }}
          serverPage={{ total: result.total, offset: (result.page - 1) * result.pageSize }}
          filters={
            <>
              <FilterTabs
                label="Filter invoices by status"
                tabs={[
                  { label: "All", href: href(), active: !filters.status },
                  ...INVOICE_STATES.map((status) => ({ label: invoiceStateLabels[status], href: href(status), active: filters.status === status })),
                ]}
              />
              <form action="/admin/invoices" className="flex flex-wrap gap-2 border-b border-line px-4 py-3 sm:px-5">
                {filters.status ? <input type="hidden" name="status" value={filters.status} /> : null}
                <div className="relative min-w-56 flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
                  <Input name="search" type="search" defaultValue={filters.search} placeholder="Search number or client" aria-label="Search invoices" className="pl-9" />
                </div>
                <button type="submit" className={buttonClasses("secondary", "md")}>
                  Search
                </button>
              </form>
            </>
          }
          empty={
            <EmptyState
              title={filters.search || filters.status ? "No invoices match" : "No invoices yet"}
              description="Create one for a client, or turn an accepted proposal into an invoice from its page."
              action={
                canCreate ? (
                  <Link href="/admin/invoices/new" className={buttonClasses("secondary")}>
                    New invoice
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
