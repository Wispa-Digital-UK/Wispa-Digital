import { CheckCheck, RotateCcw } from "lucide-react";
import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { DataTable, DeleteAction, RecordCell, RunAction, TableActions, ViewAction } from "@/components/admin/data-table";
import { EnquiryDetails } from "@/components/admin/details";
import { FilterTabs } from "@/components/admin/FilterTabs";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { Card } from "@/components/ui/card";
import { requirePermission } from "@/lib/session";
import { initials } from "@/lib/text";
import { listHref } from "@/lib/url";
import { firstParam, formatDateTime, parsePage, truncate } from "@/lib/utils";
import { listEnquiries } from "@/services/enquiries";
import type { EnquiryStatus } from "@/types/models/inbox";
import { deleteEnquiryAction, setEnquiryStatusAction } from "./actions";

export const metadata: Metadata = { title: "Enquiries" };

export default async function EnquiriesPage({ searchParams }: PageProps<"/admin/enquiries">) {
  const actor = await requirePermission("inbox:manage");
  const params = await searchParams;
  const rawStatus = firstParam(params.status);
  const status: EnquiryStatus | undefined = rawStatus === "new" || rawStatus === "handled" ? rawStatus : undefined;
  const page = parsePage(params.page);
  const result = await listEnquiries(actor, { page, status });

  const href = (filter?: EnquiryStatus, p?: number) => listHref("/admin/enquiries", { status: filter, page: p });

  return (
    <>
      <AdminPageHeader title="Enquiries" description="Messages from the contact form." />
      <Card className="overflow-hidden">
        <DataTable
          caption="Enquiries"
          title="Enquiries"
          rows={result.items}
          rowKey={(enquiry) => enquiry.id}
          searchText={(enquiry) => `${enquiry.name} ${enquiry.email} ${enquiry.company ?? ""} ${enquiry.serviceLabel ?? ""} ${enquiry.message} ${enquiry.status}`}
          serverPage={{ total: result.total, offset: (result.page - 1) * result.pageSize }}
          filters={
            <FilterTabs
              label="Filter enquiries"
              tabs={[
                { label: "All", href: href(), active: !status },
                { label: "New", href: href("new"), active: status === "new" },
                { label: "Handled", href: href("handled"), active: status === "handled" },
              ]}
            />
          }
          empty={<EmptyState title={status === "new" ? "No new enquiries" : "No enquiries yet"} description="Contact form messages will appear here." />}
          footer={<Pagination page={result.page} pageSize={result.pageSize} total={result.total} hrefFor={(p) => href(status, p)} />}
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
                  {enquiry.serviceLabel ? <span className="mr-1 font-medium text-ink-800">{enquiry.serviceLabel}:</span> : null}
                  {truncate(enquiry.message, 120)}
                </>
              ),
            },
            {
              key: "status",
              header: "Status",
              sortValue: (enquiry) => enquiry.status,
              cell: (enquiry) => <StatusBadge status={enquiry.status} />,
            },
            {
              key: "received",
              header: "Received",
              hideBelow: "lg",
              cellClassName: "whitespace-nowrap text-ink-500",
              sortValue: (enquiry) => enquiry.createdAt,
              cell: (enquiry) => formatDateTime(enquiry.createdAt),
            },
          ]}
          actions={(enquiry) => {
            const handled = enquiry.status === "handled";
            return (
              <TableActions label={`enquiry from ${enquiry.name}`}>
                <ViewAction
                  label={`enquiry from ${enquiry.name}`}
                  title={`Enquiry from ${enquiry.name}`}
                  description={`Received ${formatDateTime(enquiry.createdAt)}`}
                  editHref={`/admin/enquiries/${enquiry.id}`}
                  editLabel="Open enquiry"
                >
                  <EnquiryDetails enquiry={enquiry} />
                </ViewAction>
                <RunAction
                  action={setEnquiryStatusAction.bind(null, enquiry.id, handled ? "new" : "handled")}
                  label={handled ? `Mark enquiry from ${enquiry.name} as new` : `Mark enquiry from ${enquiry.name} as handled`}
                  tooltip={handled ? "Mark as new" : "Mark handled"}
                >
                  {handled ? <RotateCcw aria-hidden="true" /> : <CheckCheck aria-hidden="true" />}
                </RunAction>
                <DeleteAction
                  action={deleteEnquiryAction.bind(null, enquiry.id)}
                  label={`enquiry from ${enquiry.name}`}
                  title="Delete this enquiry?"
                  body="The message will be permanently deleted."
                />
              </TableActions>
            );
          }}
        />
      </Card>
    </>
  );
}
