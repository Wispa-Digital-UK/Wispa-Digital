import type { Metadata } from "next";
import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { StaffThreadList } from "@/components/admin/messages/StaffThreadList";
import { Card } from "@/components/ui/card";
import { Pagination } from "@/components/ui/Pagination";
import { requirePermission } from "@/lib/session";
import { buttonClasses } from "@/lib/ui-classes";
import { listHref, singleParams } from "@/lib/url";
import { parsePage } from "@/lib/utils";
import { staffThreadFiltersSchema } from "@/lib/validations/portal";
import { listStaffThreads } from "@/services/client-messages";

export const metadata: Metadata = { title: "Unassigned conversations" };

/**
 * Conversations from before every one had to be about a project. Each project's Inbox holds the rest, so this page
 * only lists these, to be filed under a project (`next.config.ts` sends any other /admin/messages address to Projects).
 */
export default async function UnassignedMessagesPage({ searchParams }: PageProps<"/admin/messages">) {
  const actor = await requirePermission("messages:view");
  const params = singleParams(await searchParams);
  const filters = { ...staffThreadFiltersSchema.parse(params), show: "unassigned" as const };
  const page = parsePage(params.page);
  const result = await listStaffThreads(actor, filters, page);
  const href = (p?: number) => listHref("/admin/messages", { show: "unassigned", client: filters.client, page: p });

  return (
    <>
      <AdminPageHeader
        title="Unassigned conversations"
        back={{ href: "/admin/projects", label: "Projects" }}
        description="Older conversations that aren’t about one project. Open one and file it under a project: from then on it lives in that project’s Inbox."
        actions={
          filters.client ? (
            <Link href={href()} className={buttonClasses("secondary")}>
              Show every client
            </Link>
          ) : null
        }
      />
      <Card className="overflow-hidden">
        <StaffThreadList threads={result.items} empty="Nothing to file: every conversation is in a project." />
        <Pagination page={result.page} pageSize={result.pageSize} total={result.total} hrefFor={href} />
      </Card>
    </>
  );
}
