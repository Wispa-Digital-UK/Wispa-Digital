import type { Metadata } from "next";
import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { FilterTabs } from "@/components/admin/FilterTabs";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { Card } from "@/components/ui/card";
import { Table, TD, TH, THead, TR } from "@/components/ui/table";
import { requirePermission } from "@/lib/session";
import { listHref } from "@/lib/url";
import { firstParam, formatDateTime, parsePage, truncate } from "@/lib/utils";
import { listEnquiries } from "@/services/enquiries";
import type { EnquiryStatus } from "@/types/models/inbox";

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
      <Card>
        <FilterTabs
          label="Filter enquiries"
          tabs={[
            { label: "All", href: href(), active: !status },
            { label: "New", href: href("new"), active: status === "new" },
            { label: "Handled", href: href("handled"), active: status === "handled" },
          ]}
        />
        {result.items.length === 0 ? (
          <EmptyState title={status === "new" ? "No new enquiries" : "No enquiries yet"} description="Contact form messages will appear here." />
        ) : (
          <>
            <Table>
              <THead>
                <tr>
                  <TH>From</TH>
                  <TH>Message</TH>
                  <TH>Status</TH>
                  <TH>Received</TH>
                </tr>
              </THead>
              <tbody>
                {result.items.map((enquiry) => (
                  <TR key={enquiry.id}>
                    <TD>
                      <Link href={`/admin/enquiries/${enquiry.id}`} className={enquiry.status === "new" ? "font-semibold text-ink-950 hover:text-accent-700" : "text-ink-800 hover:text-accent-700"}>
                        {enquiry.name}
                      </Link>
                      <p className="text-xs text-ink-500">{enquiry.email}</p>
                    </TD>
                    <TD className="max-w-md text-ink-600">
                      {enquiry.serviceLabel ? <span className="mr-1 font-medium text-ink-800">{enquiry.serviceLabel}:</span> : null}
                      {truncate(enquiry.message, 120)}
                    </TD>
                    <TD>
                      <StatusBadge status={enquiry.status} />
                    </TD>
                    <TD className="whitespace-nowrap text-ink-500">{formatDateTime(enquiry.createdAt)}</TD>
                  </TR>
                ))}
              </tbody>
            </Table>
            <Pagination page={result.page} pageSize={result.pageSize} total={result.total} hrefFor={(p) => href(status, p)} />
          </>
        )}
      </Card>
    </>
  );
}
