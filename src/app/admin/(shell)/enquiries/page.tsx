import { ArrowRight, CheckCheck, Download, Inbox, RotateCcw, Search } from "lucide-react";
import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { DataTable, DeleteAction, RecordCell, RunAction, TableActions, ViewAction } from "@/components/admin/data-table";
import { EnquiryDetails } from "@/components/admin/details";
import { FilterTabs } from "@/components/admin/FilterTabs";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { Select } from "@/components/ui/Select";
import { Card } from "@/components/ui/card";
import { enquiryStatusLabels } from "@/config/crm";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { initials } from "@/lib/text";
import { buttonClasses } from "@/lib/ui-classes";
import { listHref, singleParams } from "@/lib/url";
import { formatWithZone } from "@/lib/dates";
import { parsePage, truncate } from "@/lib/utils";
import { enquiryFiltersSchema } from "@/lib/validations/inbox";
import { countEnquiriesByStatus, listEnquiries } from "@/services/enquiries";
import { ENQUIRY_STATUSES, type EnquiryStatus } from "@/types/models/inbox";
import { deleteEnquiryAction, setEnquiryStatusAction } from "./actions";
import { LocalTime } from "@/components/ui/LocalTime";

export const metadata: Metadata = { title: "Enquiries" };

export default async function EnquiriesPage({ searchParams }: PageProps<"/admin/enquiries">) {
  const actor = await requirePermission("enquiries:view");
  const params = singleParams(await searchParams);
  const filters = enquiryFiltersSchema.parse(params);
  const page = parsePage(params.page);
  const [result, counts] = await Promise.all([listEnquiries(actor, { ...filters, page }), countEnquiriesByStatus(actor)]);

  const href = (status?: EnquiryStatus, p?: number) => listHref("/admin/enquiries", { ...filters, status, page: p });
  const exportQuery = new URLSearchParams(Object.entries(filters).filter((entry): entry is [string, string] => Boolean(entry[1])));
  const canEdit = can(actor, "enquiries:edit");
  const canDelete = can(actor, "enquiries:delete");

  return (
    <>
      <AdminPageHeader
        title="Enquiries"
        description="Messages from the contact form. Turn a promising one into a lead from its page."
        actions={
          can(actor, "enquiries:export") && result.total > 0 ? (
            <a href={`/admin/enquiries/export${exportQuery.size ? `?${exportQuery}` : ""}`} className={buttonClasses("secondary")} download>
              <Download aria-hidden="true" /> Export CSV
            </a>
          ) : null
        }
      />
      <Card className="overflow-hidden">
        <DataTable
          caption="Enquiries"
          title="Enquiries"
          rows={result.items}
          rowKey={(enquiry) => enquiry.id}
          searchText={(enquiry) => `${enquiry.name} ${enquiry.email} ${enquiry.company ?? ""} ${enquiry.serviceLabel ?? ""} ${enquiry.message}`}
          serverPage={{ total: result.total, offset: (result.page - 1) * result.pageSize }}
          filters={
            <>
              <FilterTabs
                label="Filter enquiries by status"
                tabs={[
                  { label: `All · ${counts.all}`, href: href(), active: !filters.status },
                  ...ENQUIRY_STATUSES.map((status) => ({
                    label: `${enquiryStatusLabels[status]} · ${counts[status]}`,
                    href: href(status),
                    active: filters.status === status,
                  })),
                ]}
              />
              <form action="/admin/enquiries" className="flex flex-wrap items-end gap-2 border-b border-line px-4 py-3 sm:px-5">
                {filters.status ? <input type="hidden" name="status" value={filters.status} /> : null}
                <div className="relative min-w-56 flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
                  <Input name="search" type="search" defaultValue={filters.search} placeholder="Search name, email, company or message" aria-label="Search enquiries" className="pl-9" />
                </div>
                <Select name="assignee" defaultValue={filters.assignee ?? ""} aria-label="Assigned to" className="w-44">
                  <option value="">Anyone</option>
                  <option value="me">Assigned to me</option>
                  <option value="none">Unassigned</option>
                </Select>
                <button type="submit" className={buttonClasses("secondary", "md")}>
                  Apply
                </button>
              </form>
            </>
          }
          empty={
            <EmptyState
              title={filters.search || filters.assignee ? "No enquiries match" : filters.status ? `Nothing marked ${enquiryStatusLabels[filters.status].toLowerCase()}` : "No enquiries yet"}
              description="Contact form messages will appear here."
            />
          }
          footer={<Pagination page={result.page} pageSize={result.pageSize} total={result.total} hrefFor={(p) => href(filters.status, p)} />}
          columns={[
            {
              key: "from",
              header: "From",
              sortValue: (enquiry) => enquiry.name,
              cell: (enquiry) => (
                <RecordCell
                  title={enquiry.name}
                  href={`/admin/enquiries/${enquiry.id}`}
                  subtitle={enquiry.email}
                  fallback={initials(enquiry.name)}
                  shape="circle"
                  emphasis={enquiry.status === "new"}
                />
              ),
            },
            {
              key: "message",
              header: "Message",
              hideBelow: "md",
              cellClassName: "min-w-64 max-w-md text-[13px] leading-5 text-ink-600",
              cell: (enquiry) => (
                <>
                  {enquiry.status === "spam" && enquiry.screenNote ? (
                    <Badge tone="warning" className="mr-1.5 align-[1px]">
                      Sales pitch
                    </Badge>
                  ) : null}
                  {enquiry.source === "quote" ? (
                    <Badge tone="accent" className="mr-1.5 align-[1px]">
                      Quote{enquiry.budget ? ` · ${enquiry.budget}` : ""}
                    </Badge>
                  ) : null}
                  {enquiry.serviceLabel ? <span className="mr-1 font-medium text-ink-800">{enquiry.serviceLabel}:</span> : null}
                  {truncate(enquiry.message, 120)}
                </>
              ),
            },
            {
              key: "status",
              header: "Status",
              sortValue: (enquiry) => enquiry.status,
              cell: (enquiry) => <StatusBadge status={enquiry.status} label={enquiryStatusLabels[enquiry.status]} />,
            },
            {
              key: "owner",
              header: "Owner",
              hideBelow: "xl",
              cellClassName: "text-ink-700",
              sortValue: (enquiry) => enquiry.assignedToName,
              cell: (enquiry) => enquiry.assignedToName ?? <span className="text-ink-400">Nobody</span>,
            },
            {
              key: "received",
              header: "Received",
              hideBelow: "lg",
              cellClassName: "whitespace-nowrap text-ink-500",
              sortValue: (enquiry) => enquiry.createdAt,
              cell: (enquiry) => <LocalTime value={enquiry.createdAt} />,
            },
          ]}
          actions={(enquiry) => {
            const closed = enquiry.status === "closed";
            return (
              <TableActions label={`enquiry from ${enquiry.name}`}>
                <ViewAction
                  label={`enquiry from ${enquiry.name}`}
                  title={`Enquiry from ${enquiry.name}`}
                  description={`${enquiry.reference} · Received ${formatWithZone(enquiry.createdAt)}`}
                  editHref={`/admin/enquiries/${enquiry.id}`}
                  editLabel={
                    <>
                      Open enquiry <ArrowRight aria-hidden="true" />
                    </>
                  }
                  icon={<Inbox />}
                  eyebrow="Enquiry details"
                >
                  <EnquiryDetails enquiry={enquiry} />
                </ViewAction>
                {canEdit ? (
                  <RunAction
                    action={setEnquiryStatusAction.bind(null, enquiry.id, closed ? "in_progress" : "closed")}
                    label={closed ? `Reopen the enquiry from ${enquiry.name}` : `Close the enquiry from ${enquiry.name}`}
                    tooltip={closed ? "Reopen" : "Close"}
                  >
                    {closed ? <RotateCcw aria-hidden="true" /> : <CheckCheck aria-hidden="true" />}
                  </RunAction>
                ) : null}
                {canDelete ? (
                  <DeleteAction
                    action={deleteEnquiryAction.bind(null, enquiry.id)}
                    label={`enquiry from ${enquiry.name}`}
                    title="Delete this enquiry?"
                    body="The message and its notes will be permanently deleted."
                  />
                ) : null}
              </TableActions>
            );
          }}
        />
      </Card>
    </>
  );
}
