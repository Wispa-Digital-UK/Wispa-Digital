import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { DeleteAction } from "@/components/admin/data-table/DeleteAction";
import { ActionButton } from "@/components/admin/row-actions";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { Select } from "@/components/ui/Select";
import { Card } from "@/components/ui/card";
import { Table, TD, TH, THead, TR } from "@/components/ui/table";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { buttonClasses } from "@/lib/ui-classes";
import { humanize } from "@/lib/text";
import { listHref } from "@/lib/url";
import { firstParam, formatDateTime, parsePage } from "@/lib/utils";
import { activityEntityTypes, listActivity } from "@/services/activity-log";
import { clearActivityAction, deleteActivityAction } from "./actions";

export const metadata: Metadata = { title: "Activity log" };

export default async function ActivityPage({ searchParams }: PageProps<"/admin/activity">) {
  const actor = await requirePermission("activity:read");
  const params = await searchParams;
  const types = await activityEntityTypes();
  const rawType = firstParam(params.type);
  const entityType = rawType && types.includes(rawType) ? rawType : undefined;
  const page = parsePage(params.page);
  const result = await listActivity(actor, { page, entityType });

  const href = (p: number) => listHref("/admin/activity", { type: entityType, page: p });
  const canDelete = can(actor.role, "activity:delete");
  const scope = entityType ? `${humanize(entityType).toLowerCase()} entries` : "entries";

  return (
    <>
      <AdminPageHeader
        title="Activity log"
        description="Every change made in the admin: who did what, and when."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <form action="/admin/activity" className="flex items-center gap-2">
              <label htmlFor="activity-type" className="text-[13px] text-ink-600">
                Show
              </label>
              <Select id="activity-type" name="type" defaultValue={entityType ?? ""} className="w-48">
                <option value="">All changes</option>
                {types.map((type) => (
                  <option key={type} value={type}>
                    {humanize(type)}
                  </option>
                ))}
              </Select>
              <button type="submit" className={buttonClasses("secondary")}>
                Filter
              </button>
            </form>
            {canDelete && result.total > 0 ? (
              <ActionButton
                action={clearActivityAction.bind(null, entityType ?? null)}
                variant="danger"
                size="md"
                redirectTo="/admin/activity"
                confirm={{
                  title: entityType ? `Remove all ${scope}?` : "Clear the whole activity log?",
                  body: `All ${result.total} ${scope} will be removed for good. Changes made from now on are still recorded.`,
                  confirmLabel: "Remove",
                }}
              >
                {entityType ? "Clear these" : "Clear log"}
              </ActionButton>
            ) : null}
          </div>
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
                  {canDelete ? (
                    <TH>
                      <span className="sr-only">Actions</span>
                    </TH>
                  ) : null}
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
                      <p className="text-xs text-ink-500">{humanize(entry.entityType)}</p>
                    </TD>
                    {canDelete ? (
                      <TD className="w-14 text-right">
                        <DeleteAction
                          action={deleteActivityAction.bind(null, entry.id)}
                          label={`the entry “${entry.summary}”`}
                          title="Remove this entry?"
                          body={<>“{entry.summary}” will be removed from the activity log for good.</>}
                          confirmLabel="Remove"
                        />
                      </TD>
                    ) : null}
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
