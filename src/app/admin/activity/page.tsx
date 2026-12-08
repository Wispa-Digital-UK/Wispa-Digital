import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Select } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { Table, TD, TH, THead, TR } from "@/components/ui/Table";
import { requirePermission } from "@/lib/session";
import { firstParam, formatDateTime, parsePage } from "@/lib/utils";
import { activityEntityTypes, listActivity } from "@/services/activity-log";

export const metadata: Metadata = { title: "Activity log" };

const label = (entityType: string) => entityType.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

export default async function ActivityPage({ searchParams }: PageProps<"/admin/activity">) {
  const actor = await requirePermission("activity:read");
  const params = await searchParams;
  const types = await activityEntityTypes();
  const rawType = firstParam(params.type);
  const entityType = rawType && types.includes(rawType) ? rawType : undefined;
  const page = parsePage(params.page);
  const result = await listActivity(actor, { page, entityType });

  const href = (p: number) => {
    const query = new URLSearchParams();
    if (entityType) query.set("type", entityType);
    if (p > 1) query.set("page", String(p));
    const qs = query.toString();
    return `/admin/activity${qs ? `?${qs}` : ""}`;
  };

  return (
    <>
      <AdminPageHeader
        title="Activity log"
        description="Every change made in the admin: who did what, and when. Read-only."
        actions={
          <form action="/admin/activity" className="flex items-center gap-2">
            <label htmlFor="activity-type" className="text-[13px] text-ink-600">
              Show
            </label>
            <Select id="activity-type" name="type" defaultValue={entityType ?? ""} className="w-48">
              <option value="">All changes</option>
              {types.map((type) => (
                <option key={type} value={type}>
                  {label(type)}
                </option>
              ))}
            </Select>
            <button type="submit" className="h-10 rounded-lg border border-ink-200 bg-white px-3 text-sm font-medium text-ink-800 hover:bg-ink-50">
              Filter
            </button>
          </form>
        }
      />
      <Card>
        {result.items.length === 0 ? (
          <EmptyState title="No activity yet" />
        ) : (
          <>
            <Table>
              <THead>
                <tr>
                  <TH>When</TH>
                  <TH>Who</TH>
                  <TH>Action</TH>
                  <TH>What</TH>
                </tr>
              </THead>
              <tbody>
                {result.items.map((entry) => (
                  <TR key={entry.id}>
                    <TD className="whitespace-nowrap text-ink-500">{formatDateTime(entry.createdAt)}</TD>
                    <TD className="text-ink-700">{entry.actorEmail}</TD>
                    <TD>
                      <StatusBadge status={entry.action} />
                    </TD>
                    <TD>
                      <p className="text-ink-900">{entry.summary}</p>
                      <p className="text-xs text-ink-500">{label(entry.entityType)}</p>
                    </TD>
                  </TR>
                ))}
              </tbody>
            </Table>
            <Pagination page={result.page} pageSize={result.pageSize} total={result.total} hrefFor={href} />
          </>
        )}
      </Card>
    </>
  );
}
