import { Download, Search, SlidersHorizontal } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { DeleteAction } from "@/components/admin/data-table/DeleteAction";
import { ActionButton } from "@/components/admin/row-actions";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { Select } from "@/components/ui/Select";
import { Card } from "@/components/ui/card";
import { Table, TD, TH, THead, TR } from "@/components/ui/table";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { buttonClasses } from "@/lib/ui-classes";
import { humanize } from "@/lib/text";
import { listHref, singleParams } from "@/lib/url";
import { parsePage } from "@/lib/utils";
import { activityFiltersSchema } from "@/lib/validations/system";
import { activityFilterOptions, listActivity, KEPT_ENTITIES } from "@/services/activity-log";
import { clearActivityAction, deleteActivityAction } from "./actions";
import { LocalTime } from "@/components/ui/LocalTime";

export const metadata: Metadata = { title: "Activity log" };

const labelClass = "mb-1 block text-[11px] font-medium text-ink-500";

export default async function ActivityPage({ searchParams }: PageProps<"/admin/activity">) {
  const actor = await requirePermission("activity:view");
  const params = singleParams(await searchParams);
  const filters = activityFiltersSchema.parse(params);
  const page = parsePage(params.page);
  const [result, options] = await Promise.all([listActivity(actor, { ...filters, page }), activityFilterOptions()]);

  const query = { type: filters.entityType, action: filters.action, user: filters.actorEmail, from: filters.from, to: filters.to, search: filters.search };
  const href = (p: number) => listHref("/admin/activity", { ...query, page: p });
  const exportHref = listHref("/admin/activity/export", query);
  const filtered = Object.values(query).some(Boolean);
  const onlyType = filters.entityType && !filters.action && !filters.actorEmail && !filters.from && !filters.to && !filters.search;
  const canDelete = can(actor, "activity:delete");
  const scope = filters.entityType ? `${humanize(filters.entityType).toLowerCase()} entries` : "entries";

  return (
    <>
      <AdminPageHeader
        title="Activity log"
        description="Every change made in the admin: who did what, and when."
        actions={
          <>
            {can(actor, "activity:export") && result.total > 0 ? (
              <a href={exportHref} className={buttonClasses("secondary")} download>
                <Download aria-hidden="true" /> Export CSV
              </a>
            ) : null}
            {canDelete && result.total > 0 && (!filtered || onlyType) && !KEPT_ENTITIES.includes(filters.entityType ?? "") ? (
              <ActionButton
                action={clearActivityAction.bind(null, filters.entityType ?? null)}
                variant="danger"
                size="md"
                redirectTo="/admin/activity"
                confirm={{
                  title: filters.entityType ? `Remove all ${scope}?` : "Clear the whole activity log?",
                  body: `${filters.entityType ? `All ${result.total} ${scope}` : "Every entry except candidates’ hiring history"} will be removed for good. Changes made from now on are still recorded.`,
                  confirmLabel: "Remove",
                }}
              >
                {filters.entityType ? "Clear these" : "Clear log"}
              </ActionButton>
            ) : null}
          </>
        }
      />

      <form
        action="/admin/activity"
        className="mb-5 grid gap-3 rounded-2xl bg-card p-4 shadow-soft ring-1 ring-line sm:grid-cols-2 lg:grid-cols-[minmax(200px,1.5fr)_repeat(3,minmax(0,1fr))] xl:grid-cols-[minmax(200px,1.5fr)_repeat(5,minmax(0,1fr))_auto]"
      >
        <div className="sm:col-span-2 lg:col-span-1">
          <label htmlFor="activity-search" className={labelClass}>
            Search
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
            <Input id="activity-search" name="search" type="search" defaultValue={filters.search} placeholder="What changed" className="pl-9" />
          </div>
        </div>
        <div>
          <label htmlFor="activity-type" className={labelClass}>
            Record
          </label>
          <Select id="activity-type" name="type" defaultValue={filters.entityType ?? ""}>
            <option value="">Any record</option>
            {options.entityTypes.map((type) => (
              <option key={type} value={type}>
                {humanize(type)}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label htmlFor="activity-action" className={labelClass}>
            Action
          </label>
          <Select id="activity-action" name="action" defaultValue={filters.action ?? ""}>
            <option value="">Any action</option>
            {options.actions.map((action) => (
              <option key={action} value={action}>
                {humanize(action)}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label htmlFor="activity-user" className={labelClass}>
            Who
          </label>
          <Select id="activity-user" name="user" defaultValue={filters.actorEmail ?? ""}>
            <option value="">Anyone</option>
            {options.actors.map((email) => (
              <option key={email} value={email}>
                {email}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label htmlFor="activity-from" className={labelClass}>
            From
          </label>
          <Input id="activity-from" name="from" type="date" defaultValue={filters.from} />
        </div>
        <div>
          <label htmlFor="activity-to" className={labelClass}>
            To
          </label>
          <Input id="activity-to" name="to" type="date" defaultValue={filters.to} />
        </div>
        <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-4 xl:col-span-1">
          <button type="submit" className={buttonClasses("secondary", "md")}>
            <SlidersHorizontal aria-hidden="true" /> Apply
          </button>
          {filtered ? (
            <Link href="/admin/activity" className={buttonClasses("ghost", "md")}>
              Reset
            </Link>
          ) : null}
        </div>
      </form>

      <Card>
        {result.items.length === 0 ? (
          <EmptyState title={filtered ? "Nothing matches these filters" : "No activity yet"} description={filtered ? "Try a wider date range or reset the filters." : undefined} />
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
                    <TD className="whitespace-nowrap text-ink-500"><LocalTime value={entry.createdAt} /></TD>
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
                        {KEPT_ENTITIES.includes(entry.entityType) ? null : (
                          <DeleteAction
                            action={deleteActivityAction.bind(null, entry.id)}
                            label={`the entry “${entry.summary}”`}
                            title="Remove this entry?"
                            body={<>“{entry.summary}” will be removed from the activity log for good.</>}
                            confirmLabel="Remove"
                          />
                        )}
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
