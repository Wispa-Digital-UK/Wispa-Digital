import "server-only";
import { BREAKDOWN_LIMIT } from "@/config/analytics";
import { leadSourceLabels } from "@/config/crm";
import { foldBreakdown } from "@/lib/analytics";
import { roundMoney } from "@/lib/billing";
import { query, queryOne } from "@/lib/db";
import { assertCan } from "@/lib/permissions";
import { INVOICES_TABLE, PAYMENTS_TABLE, PROPOSALS_TABLE } from "@/models/billing";
import { CLIENTS_TABLE, LEADS_TABLE } from "@/models/crm";
import type { AnalyticsRange, AnalyticsReport } from "@/types/analytics";
import type { AdminActor } from "@/types/auth";
import type { LeadSource } from "@/types/models/crm";

/* Every query takes the range as $1 (first day) and $2 (last day), both ends included. */

/** Per day in the range: leads added, leads won and money received. */
async function dailyCounts(range: AnalyticsRange) {
  return query<{ day: string; created: number; won: number; collected: string }>(
    `with days as (select generate_series($1::date, $2::date, interval '1 day')::date as day),
     created as (
       select created_at::date as day, count(*)::int as n from ${LEADS_TABLE}
       where created_at >= $1::date and created_at < $2::date + 1 group by 1
     ),
     won as (
       select stage_changed_at::date as day, count(*)::int as n from ${LEADS_TABLE}
       where stage = 'won' and stage_changed_at >= $1::date and stage_changed_at < $2::date + 1 group by 1
     ),
     paid as (
       select paid_on as day, sum(amount) as n from ${PAYMENTS_TABLE} where paid_on between $1::date and $2::date group by 1
     )
     select to_char(d.day, 'YYYY-MM-DD') as day, coalesce(c.n, 0) as created, coalesce(w.n, 0) as won, coalesce(p.n, 0) as collected
     from days d
     left join created c on c.day = d.day
     left join won w on w.day = d.day
     left join paid p on p.day = d.day
     order by d.day`,
    [range.from, range.to],
  );
}

/**
 * The leads added in the range and how far each got. A lead counts as contacted or proposed once its stage is
 * past that point, or once it has been sent a proposal, so a lost lead still shows how far it went.
 */
async function leadFunnel(range: AnalyticsRange) {
  return queryOne<{ total: number; contacted: number; proposed: number; negotiating: number; won: number; sources: { source: LeadSource; count: number }[] | null }>(
    `with cohort as (
       select l.stage, l.source,
         exists (select 1 from ${PROPOSALS_TABLE} p where p.lead_id = l.id and p.status <> 'draft') as proposed
       from ${LEADS_TABLE} l
       where l.created_at >= $1::date and l.created_at < $2::date + 1
     )
     select count(*)::int as total,
       count(*) filter (where stage in ('contacted', 'proposal_sent', 'negotiation', 'won') or proposed)::int as contacted,
       count(*) filter (where stage in ('proposal_sent', 'negotiation', 'won') or proposed)::int as proposed,
       count(*) filter (where stage in ('negotiation', 'won'))::int as negotiating,
       count(*) filter (where stage = 'won')::int as won,
       (select json_agg(s order by s.count desc) from (select source, count(*)::int as count from cohort group by source) s) as sources
     from cohort`,
    [range.from, range.to],
  );
}

/** Leads decided in the range, whenever they were added. */
async function leadOutcomes(range: AnalyticsRange) {
  return queryOne<{ won: number; lost: number; won_value: string }>(
    `select count(*) filter (where stage = 'won')::int as won,
            count(*) filter (where stage = 'lost')::int as lost,
            coalesce(sum(budget) filter (where stage = 'won'), 0) as won_value
     from ${LEADS_TABLE}
     where stage in ('won', 'lost') and stage_changed_at >= $1::date and stage_changed_at < $2::date + 1`,
    [range.from, range.to],
  );
}

/** Invoices issued in the range (not drafts or cancelled ones): their total, and their lines grouped by description. */
async function invoicedServices(range: AnalyticsRange) {
  const issued = `i.status not in ('draft', 'cancelled') and i.issue_date between $1::date and $2::date`;
  const [totals, services] = await Promise.all([
    queryOne<{ total: string; count: number }>(
      `select coalesce(sum(i.total), 0) as total, count(*)::int as count from ${INVOICES_TABLE} i where ${issued}`,
      [range.from, range.to],
    ),
    query<{ label: string; value: string }>(
      `select min(btrim(item ->> 'description')) as label,
              sum((item ->> 'quantity')::numeric * (item ->> 'unitPrice')::numeric) as value
       from ${INVOICES_TABLE} i cross join jsonb_array_elements(i.items) as item
       where ${issued}
       group by lower(btrim(item ->> 'description'))
       order by value desc`,
      [range.from, range.to],
    ),
  ]);
  return { totals, services };
}

/** Money received and clients added per month, the 12 months up to the end of the range. */
async function monthly(range: AnalyticsRange) {
  return query<{ month: string; paid: string; clients: number }>(
    `with months as (
       select generate_series(date_trunc('month', $1::date) - interval '11 months', date_trunc('month', $1::date), interval '1 month')::date as m
     )
     select to_char(m, 'YYYY-MM') as month,
       (select coalesce(sum(amount), 0) from ${PAYMENTS_TABLE} where paid_on >= m and paid_on < m + interval '1 month') as paid,
       (select count(*)::int from ${CLIENTS_TABLE} where created_at >= m and created_at < m + interval '1 month') as clients
     from months
     order by m`,
    [range.to],
  );
}

async function newClients(range: AnalyticsRange) {
  return queryOne<{ count: number }>(
    `select count(*)::int as count from ${CLIENTS_TABLE} where created_at >= $1::date and created_at < $2::date + 1`,
    [range.from, range.to],
  );
}

/** Leads, revenue and clients over a range. One round of queries in parallel: the database is a long round trip away. */
export async function getAnalyticsReport(actor: AdminActor, range: AnalyticsRange): Promise<AnalyticsReport> {
  assertCan(actor, "analytics:view");
  const [days, funnel, outcomes, invoiced, months, clients] = await Promise.all([
    dailyCounts(range),
    leadFunnel(range),
    leadOutcomes(range),
    invoicedServices(range),
    monthly(range),
    newClients(range),
  ]);

  const won = outcomes?.won ?? 0;
  const lost = outcomes?.lost ?? 0;
  const collected = days.map((day) => Number(day.collected));

  return {
    range,
    leads: {
      days: days.map((day) => day.day),
      created: days.map((day) => day.created),
      won: days.map((day) => day.won),
      total: funnel?.total ?? 0,
      wonCount: won,
      lostCount: lost,
      wonValue: Number(outcomes?.won_value ?? 0),
      winRate: won + lost ? Math.round((won / (won + lost)) * 100) : null,
      funnel: [
        { label: "Added", count: funnel?.total ?? 0 },
        { label: "Contacted", count: funnel?.contacted ?? 0 },
        { label: "Proposal sent", count: funnel?.proposed ?? 0 },
        { label: "Negotiation", count: funnel?.negotiating ?? 0 },
        { label: "Won", count: funnel?.won ?? 0 },
      ],
      bySource: foldBreakdown(
        (funnel?.sources ?? []).map((row) => ({ label: leadSourceLabels[row.source], value: row.count })),
        BREAKDOWN_LIMIT,
      ),
    },
    revenue: {
      days: days.map((day) => day.day),
      collected,
      collectedTotal: roundMoney(collected.reduce((total, value) => total + value, 0)),
      invoicedTotal: Number(invoiced.totals?.total ?? 0),
      invoiceCount: invoiced.totals?.count ?? 0,
      byMonth: months.map((row) => ({ month: row.month, value: Number(row.paid) })),
      byService: foldBreakdown(
        invoiced.services.map((row) => ({ label: row.label, value: Number(row.value) })),
        BREAKDOWN_LIMIT,
      ),
    },
    clients: {
      newClients: clients?.count ?? 0,
      byMonth: months.map((row) => ({ month: row.month, value: row.clients })),
    },
  };
}
