import { Download, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { LeadBoard } from "@/components/admin/crm/LeadBoard";
import { LeadFilters } from "@/components/admin/crm/LeadFilters";
import { LeadsTable } from "@/components/admin/crm/LeadsTable";
import { LeadStatsStrip } from "@/components/admin/crm/LeadStatsStrip";
import { LeadWorkspace } from "@/components/admin/crm/LeadWorkspace";
import { ViewSwitch } from "@/components/admin/crm/ViewSwitch";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { leadStages } from "@/config/crm";
import { canSendEmail } from "@/lib/email";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { buttonClasses } from "@/lib/ui-classes";
import { listHref, singleParams } from "@/lib/url";
import { formatShortDate, parsePage } from "@/lib/utils";
import { leadFiltersSchema } from "@/lib/validations/crm";
import { listTeamOptions } from "@/services/admin-users";
import { getLeadStats, listLeadBoard, listLeads } from "@/services/leads";
import type { LeadCardMeta, LeadView } from "@/types/admin";
import { LEAD_STAGES, type Lead, type LeadStage } from "@/types/models/crm";

export const metadata: Metadata = { title: "Leads" };

export default async function LeadsPage({ searchParams }: PageProps<"/admin/leads">) {
  const actor = await requirePermission("leads:view");
  const canEmail = can(actor, "leads:edit") && canSendEmail();
  const params = singleParams(await searchParams);
  const filters = leadFiltersSchema.parse(params);
  const view: LeadView = params.view === "list" || filters.stage ? "list" : "board";
  const page = parsePage(params.page);

  const [stats, team, board, list] = await Promise.all([
    getLeadStats(actor),
    listTeamOptions(),
    view === "board" ? listLeadBoard(actor, filters) : null,
    view === "list" ? listLeads(actor, { ...filters, page }) : null,
  ]);

  const href = (next: { view?: LeadView; stage?: LeadStage; page?: number; open?: string }) =>
    listHref("/admin/leads", { ...filters, stage: next.stage, view: next.view === "list" && !next.stage ? "list" : undefined, page: next.page, open: next.open });
  const here = { view, stage: filters.stage, page };
  const shown: Lead[] = board ? LEAD_STAGES.flatMap((stage) => board.columns[stage]) : (list?.items ?? []);
  const openHref = Object.fromEntries(shown.map((lead) => [lead.id, href({ ...here, open: lead.id })]));
  const meta = Object.fromEntries(
    shown.map((lead): [string, LeadCardMeta] => [
      lead.id,
      {
        added: formatShortDate(lead.createdAt),
        followUp: lead.nextFollowUp ? formatShortDate(lead.nextFollowUp) : null,
      },
    ]),
  );
  const stageHref = Object.fromEntries(LEAD_STAGES.map((stage) => [stage, href({ view: "list", stage })])) as Record<LeadStage, string>;
  const exportQuery = new URLSearchParams(Object.entries(filters).filter((entry): entry is [string, string] => Boolean(entry[1])));
  const filtered = Boolean(filters.search || filters.assignee || filters.source || filters.priority || filters.from || filters.to);
  const total = board?.total ?? list?.total ?? 0;
  const canCreate = can(actor, "leads:create");

  return (
    <>
      <AdminPageHeader
        title="Leads"
        titleClassName="bg-linear-to-b from-ink-950 to-ink-500 bg-clip-text text-transparent"
        description={
          filters.stage ? (
            <>
              Leads in <strong className="text-ink-900">{leadStages[filters.stage].label}</strong>.{" "}
              <Link href={href({ view: "board" })} className="text-accent-700 hover:underline">
                Back to the board
              </Link>
            </>
          ) : (
            "Every potential project from first contact to signed. Drag a card to move it along."
          )
        }
        actions={
          <>
            <ViewSwitch view={view} hrefs={{ board: href({ view: "board" }), list: href({ view: "list" }) }} />
            {can(actor, "leads:export") && total > 0 ? (
              <a href={`/admin/leads/export${exportQuery.size ? `?${exportQuery}` : ""}`} className={buttonClasses("secondary")} download>
                <Download aria-hidden="true" /> Export CSV
              </a>
            ) : null}
            {canCreate ? (
              <Link href="/admin/leads/new" className={buttonClasses("primary")}>
                <Plus aria-hidden="true" /> Add lead
              </Link>
            ) : null}
          </>
        }
      />

      <div className="mb-5 grid gap-4 motion-safe:animate-rise">
        <LeadStatsStrip stats={stats} />
        <LeadFilters filters={filters} view={view} team={team} resetHref={href({ view, stage: filters.stage })} />
      </div>

      <LeadWorkspace
        leads={shown}
        team={team}
        actorId={actor.userId}
        canEdit={can(actor, "leads:edit")}
        canDelete={can(actor, "leads:delete")}
        canConvert={can(actor, "clients:create") && can(actor, "leads:edit")}
        canPropose={can(actor, "proposals:create")}
        canEmail={canEmail}
        canDeleteAnyNote={actor.role === "admin"}
      >
        <div className="motion-safe:animate-rise motion-safe:[animation-delay:80ms]">
          {total === 0 && !filtered && !filters.stage ? (
            <div className="rounded-3xl bg-card shadow-soft ring-1 ring-line">
              <EmptyState
                title="No leads yet"
                description="Add one by hand, or convert a contact enquiry into a lead from its page."
                action={
                  canCreate ? (
                    <Link href="/admin/leads/new" className={buttonClasses("primary")}>
                      <Plus aria-hidden="true" /> Add lead
                    </Link>
                  ) : undefined
                }
              />
            </div>
          ) : board ? (
            <LeadBoard
              board={board}
              openHref={openHref}
              meta={meta}
              stageHref={stageHref}
              canEdit={can(actor, "leads:edit")}
              quick={{ email: canEmail, propose: can(actor, "proposals:create") }}
            />
          ) : list ? (
            <section aria-label="Leads" className="overflow-hidden rounded-3xl bg-card shadow-soft ring-1 ring-line">
              <LeadsTable
                leads={list.items}
                openHref={openHref}
                canDelete={can(actor, "leads:delete")}
                serverPage={{ total: list.total, offset: (list.page - 1) * list.pageSize }}
                footer={<Pagination page={list.page} pageSize={list.pageSize} total={list.total} hrefFor={(p) => href({ view, stage: filters.stage, page: p })} />}
                empty={<EmptyState title="No leads match" description="Try other filters, or reset them to see every lead." />}
              />
            </section>
          ) : null}
        </div>
      </LeadWorkspace>
    </>
  );
}
