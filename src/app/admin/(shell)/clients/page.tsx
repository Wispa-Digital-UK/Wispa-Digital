import { Download, FilePlus2, FileText, Mail, Plus, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { DataTable, LinkAction, RecordCell, TableActions } from "@/components/admin/data-table";
import { EmailAction } from "@/components/admin/email/EmailAction";
import { FilterTabs } from "@/components/admin/FilterTabs";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { Card } from "@/components/ui/card";
import { clientHealthLabels, clientHealthTones, clientStatusLabels } from "@/config/crm";
import { canSendEmail } from "@/lib/email";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { initials } from "@/lib/text";
import { buttonClasses } from "@/lib/ui-classes";
import { listHref, singleParams } from "@/lib/url";
import { formatDate, formatMoney, parsePage } from "@/lib/utils";
import { clientFiltersSchema } from "@/lib/validations/crm";
import { listClients } from "@/services/clients";
import { CLIENT_STATUSES, type ClientStatus } from "@/types/models/crm";

export const metadata: Metadata = { title: "Clients" };

export default async function ClientsPage({ searchParams }: PageProps<"/admin/clients">) {
  const actor = await requirePermission("clients:view");
  const params = singleParams(await searchParams);
  const filters = clientFiltersSchema.parse(params);
  const page = parsePage(params.page);
  const result = await listClients(actor, { ...filters, page });
  const canEmail = can(actor, "clients:edit") && canSendEmail();
  const canPropose = can(actor, "proposals:create");
  const canInvoice = can(actor, "invoices:create");

  const href = (status?: ClientStatus, p?: number) => listHref("/admin/clients", { ...filters, status, page: p });
  const exportQuery = new URLSearchParams(Object.entries(filters).filter((entry): entry is [string, string] => Boolean(entry[1])));

  return (
    <>
      <AdminPageHeader
        title="Clients"
        description="Everyone you do work for. Win a lead and choose Convert to client, or add one here. Health turns at risk once an invoice is overdue."
        actions={
          <>
            {can(actor, "clients:export") && result.total > 0 ? (
              <a href={`/admin/clients/export${exportQuery.size ? `?${exportQuery}` : ""}`} className={buttonClasses("secondary")} download>
                <Download aria-hidden="true" /> Export CSV
              </a>
            ) : null}
            {can(actor, "clients:create") ? (
              <Link href="/admin/clients/new" className={buttonClasses("primary")}>
                <Plus aria-hidden="true" /> Add client
              </Link>
            ) : null}
          </>
        }
      />
      <Card className="overflow-hidden">
        <DataTable
          caption="Clients"
          title="Clients"
          rows={result.items}
          rowKey={(client) => client.id}
          searchText={(client) => `${client.name} ${client.company ?? ""} ${client.email ?? ""}`}
          serverPage={{ total: result.total, offset: (result.page - 1) * result.pageSize }}
          filters={
            <>
              <FilterTabs
                label="Filter clients by status"
                tabs={[
                  { label: "All", href: href(), active: !filters.status },
                  ...CLIENT_STATUSES.map((status) => ({ label: clientStatusLabels[status], href: href(status), active: filters.status === status })),
                ]}
              />
              <form action="/admin/clients" className="flex flex-wrap gap-2 border-b border-line px-4 py-3 sm:px-5">
                {filters.status ? <input type="hidden" name="status" value={filters.status} /> : null}
                <div className="relative min-w-56 flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
                  <Input name="search" type="search" defaultValue={filters.search} placeholder="Search name, company or email" aria-label="Search clients" className="pl-9" />
                </div>
                <button type="submit" className={buttonClasses("secondary", "md")}>
                  Search
                </button>
              </form>
            </>
          }
          empty={
            <EmptyState
              title={filters.search || filters.status ? "No clients match" : "No clients yet"}
              description="Add one, or open a lead and choose Convert to client when the work is signed."
              action={
                can(actor, "leads:view") ? (
                  <Link href="/admin/leads" className={buttonClasses("secondary")}>
                    Go to leads
                  </Link>
                ) : undefined
              }
            />
          }
          footer={<Pagination page={result.page} pageSize={result.pageSize} total={result.total} hrefFor={(p) => href(filters.status, p)} />}
          columns={[
            {
              key: "client",
              header: "Client",
              sortValue: (client) => client.name,
              cell: (client) => (
                <RecordCell title={client.name} subtitle={client.company ?? client.email} fallback={initials(client.name)} shape="circle" href={`/admin/clients/${client.id}`} />
              ),
            },
            {
              key: "status",
              header: "Status",
              sortValue: (client) => client.status,
              cell: (client) => <StatusBadge status={client.status} label={clientStatusLabels[client.status]} />,
            },
            {
              key: "health",
              header: "Health",
              hideBelow: "md",
              sortValue: (client) => client.health,
              cell: (client) => <Badge tone={clientHealthTones[client.health]}>{clientHealthLabels[client.health]}</Badge>,
            },
            {
              key: "revenue",
              header: "Paid",
              align: "right",
              hideBelow: "md",
              cellClassName: "tabular-nums text-ink-900",
              sortValue: (client) => client.revenue,
              cell: (client) => formatMoney(client.revenue || null),
            },
            {
              key: "owed",
              header: "Owed",
              align: "right",
              hideBelow: "md",
              cellClassName: "tabular-nums text-ink-900",
              sortValue: (client) => client.outstanding,
              cell: (client) => formatMoney(client.outstanding || null),
            },
            {
              key: "leads",
              header: "Leads",
              align: "right",
              hideBelow: "lg",
              cellClassName: "tabular-nums text-ink-600",
              sortValue: (client) => client.leadCount,
              cell: (client) => client.leadCount,
            },
            {
              key: "added",
              header: "Added",
              hideBelow: "lg",
              cellClassName: "whitespace-nowrap text-ink-500",
              sortValue: (client) => client.createdAt,
              cell: (client) => formatDate(client.createdAt),
            },
          ]}
          actions={(client) => (
            <TableActions label={client.name}>
              {client.email && canEmail ? (
                <EmailAction recipient={{ owner: { kind: "client", id: client.id }, to: client.email, name: client.name, subject: "A note from Wispa Digital" }} />
              ) : client.email ? (
                <LinkAction href={`mailto:${client.email}`} label={`Email ${client.name}`} tooltip="Email">
                  <Mail aria-hidden="true" />
                </LinkAction>
              ) : null}
              {canPropose ? (
                <LinkAction href={`/admin/proposals/new?client=${client.id}`} label={`New proposal for ${client.name}`} tooltip="New proposal">
                  <FilePlus2 aria-hidden="true" />
                </LinkAction>
              ) : null}
              {canInvoice ? (
                <LinkAction href={`/admin/invoices/new?client=${client.id}`} label={`New invoice for ${client.name}`} tooltip="New invoice">
                  <FileText aria-hidden="true" />
                </LinkAction>
              ) : null}
            </TableActions>
          )}
        />
      </Card>
    </>
  );
}
