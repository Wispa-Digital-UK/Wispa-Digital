import { Download, SearchCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { FilterTabs } from "@/components/admin/FilterTabs";
import { BarList } from "@/components/admin/analytics/BarList";
import { ChartCard } from "@/components/admin/analytics/ChartCard";
import { FunnelChart } from "@/components/admin/analytics/FunnelChart";
import { KpiTile } from "@/components/admin/analytics/KpiTile";
import { MonthBars } from "@/components/admin/analytics/MonthBars";
import { RangePicker } from "@/components/admin/analytics/RangePicker";
import { TrendChart } from "@/components/admin/dashboard/TrendChart";
import { tones } from "@/components/admin/dashboard/tones";
import { PrintButton } from "@/components/billing/PrintButton";
import { EmptyState } from "@/components/ui/EmptyState";
import { Card } from "@/components/ui/card";
import { analyticsTabLabels } from "@/config/analytics";
import { analyticsHref, resolveRange } from "@/lib/analytics";
import { chartValue } from "@/lib/chart";
import { can } from "@/lib/permissions";
import { seoBand } from "@/lib/seo-score";
import { requirePermission } from "@/lib/session";
import { plural } from "@/lib/text";
import { buttonClasses } from "@/lib/ui-classes";
import { singleParams } from "@/lib/url";
import { analyticsParamsSchema } from "@/lib/validations/analytics";
import { getAnalyticsReport } from "@/services/analytics";
import { getRevenueStats } from "@/services/invoices";
import { getSeoAudit } from "@/services/seo-audit";
import { ANALYTICS_TABS } from "@/types/analytics";

export const metadata: Metadata = { title: "Analytics" };

const pounds = (value: number) => chartValue(value, "pounds");

export default async function AnalyticsPage({ searchParams }: PageProps<"/admin/analytics">) {
  const actor = await requirePermission("analytics:view");
  const params = analyticsParamsSchema.parse(singleParams(await searchParams));
  const range = resolveRange(params.range, params.from, params.to, new Date().toISOString().slice(0, 10));
  const { tab } = params;
  const charts = tab === "overview" || tab === "leads" || tab === "revenue";
  const canSeo = can(actor, "seo:view");
  const canInvoices = can(actor, "invoices:view");

  const [report, money, audit] = await Promise.all([
    charts ? getAnalyticsReport(actor, range) : null,
    tab === "revenue" && canInvoices ? getRevenueStats(actor) : null,
    tab === "seo" && canSeo ? getSeoAudit(actor) : null,
  ]);

  const exportQuery = new URLSearchParams({ range: range.key, from: range.from, to: range.to });

  return (
    <>
      <AdminPageHeader
        title="Analytics"
        description={`Leads, revenue and clients · ${range.label}.`}
        actions={
          charts ? (
            <>
              {can(actor, "analytics:export") ? (
                <a href={`/admin/analytics/export?${exportQuery}`} className={buttonClasses("secondary")} download>
                  <Download aria-hidden="true" /> Export CSV
                </a>
              ) : null}
              <PrintButton label="Export PDF" />
            </>
          ) : undefined
        }
      />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <FilterTabs
          label="Report"
          className="border-0 p-0 sm:p-0 print:hidden"
          tabs={ANALYTICS_TABS.map((key) => ({ label: analyticsTabLabels[key], href: analyticsHref(key, range), active: tab === key }))}
        />
        {charts ? <RangePicker range={range} tab={tab} /> : null}
      </div>

      {report && tab === "overview" ? (
        <div className="grid gap-6">
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <li>
              <KpiTile label="Leads added" value={String(report.leads.total)} note={`${report.leads.wonCount} won in the same days`} />
            </li>
            <li>
              <KpiTile
                label="Win rate"
                value={report.leads.winRate === null ? "–" : `${report.leads.winRate}%`}
                note={`${plural(report.leads.wonCount + report.leads.lostCount, "lead")} decided`}
              />
            </li>
            <li>
              <KpiTile label="Money in" value={pounds(report.revenue.collectedTotal)} note={`${pounds(report.revenue.invoicedTotal)} invoiced`} />
            </li>
            <li>
              <KpiTile label="New clients" value={String(report.clients.newClients)} note={`${pounds(report.leads.wonValue)} in won budgets`} />
            </li>
          </ul>
          <div className="grid gap-6 xl:grid-cols-2">
            <ChartCard title="Leads over time" description="Leads added and won each day.">
              <TrendChart
                days={report.leads.days}
                endsToday={range.endsToday}
                series={[
                  { label: "Added", color: tones.teal.color, values: report.leads.created },
                  { label: "Won", color: tones.sun.color, values: report.leads.won },
                ]}
              />
            </ChartCard>
            <ChartCard title="Revenue by month" description="Payments received, up to the end of the range.">
              <MonthBars months={report.revenue.byMonth} unit="pounds" color={tones.teal.color} caption="Payments received per month" />
            </ChartCard>
            <ChartCard title="Conversion funnel" description="How far the leads added in this range have got. Percentages are of the step before.">
              <FunnelChart steps={report.leads.funnel} />
            </ChartCard>
            <ChartCard title="Client acquisition" description="New clients each month.">
              <MonthBars months={report.clients.byMonth} color={tones.violet.color} caption="New clients per month" />
            </ChartCard>
          </div>
        </div>
      ) : null}

      {report && tab === "leads" ? (
        <div className="grid gap-6">
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <li>
              <KpiTile label="Leads added" value={String(report.leads.total)} />
            </li>
            <li>
              <KpiTile label="Won" value={String(report.leads.wonCount)} note={`${pounds(report.leads.wonValue)} in budgets`} />
            </li>
            <li>
              <KpiTile label="Lost" value={String(report.leads.lostCount)} />
            </li>
            <li>
              <KpiTile label="Win rate" value={report.leads.winRate === null ? "–" : `${report.leads.winRate}%`} note="Won out of won and lost" />
            </li>
          </ul>
          <ChartCard title="Leads over time" description="Leads added and won each day.">
            <TrendChart
              days={report.leads.days}
              endsToday={range.endsToday}
              series={[
                { label: "Added", color: tones.teal.color, values: report.leads.created },
                { label: "Won", color: tones.sun.color, values: report.leads.won },
              ]}
            />
          </ChartCard>
          <div className="grid gap-6 xl:grid-cols-2">
            <ChartCard title="Conversion funnel" description="How far the leads added in this range have got. Percentages are of the step before.">
              <FunnelChart steps={report.leads.funnel} />
            </ChartCard>
            <ChartCard title="Where leads come from" description="Leads added in this range, by source.">
              <BarList items={report.leads.bySource} caption="Leads by source" empty="No leads were added in this range." />
            </ChartCard>
          </div>
        </div>
      ) : null}

      {report && tab === "revenue" ? (
        <div className="grid gap-6">
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <li>
              <KpiTile label="Money in" value={pounds(report.revenue.collectedTotal)} note="Payments received in the range" />
            </li>
            <li>
              <KpiTile label="Invoiced" value={pounds(report.revenue.invoicedTotal)} note={plural(report.revenue.invoiceCount, "invoice") + " issued"} />
            </li>
            {money ? (
              <>
                <li>
                  <KpiTile label="Outstanding now" value={pounds(money.outstanding)} note="Sent and not yet paid" />
                </li>
                <li>
                  <KpiTile label="Overdue now" value={pounds(money.overdueValue)} note={plural(money.overdueCount, "invoice") + " past due"} />
                </li>
              </>
            ) : null}
          </ul>
          <ChartCard title="Money in" description="Payments received each day.">
            <TrendChart
              days={report.revenue.days}
              endsToday={range.endsToday}
              unit="pounds"
              series={[{ label: "Received", color: tones.teal.color, values: report.revenue.collected }]}
            />
          </ChartCard>
          <div className="grid gap-6 xl:grid-cols-2">
            <ChartCard title="Revenue by month" description="Payments received, up to the end of the range.">
              <MonthBars months={report.revenue.byMonth} unit="pounds" color={tones.teal.color} caption="Payments received per month" />
            </ChartCard>
            <ChartCard title="Revenue by service" description="Invoice lines issued in this range, before discount and VAT.">
              <BarList items={report.revenue.byService} unit="pounds" caption="Invoiced amount by service" empty="No invoices were issued in this range." />
            </ChartCard>
          </div>
        </div>
      ) : null}

      {tab === "projects" ? (
        <Card>
          <EmptyState
            title="Projects arrive in Phase 3"
            description="Once projects are tracked, this tab shows them by status, delivery on time and budget used."
          />
        </Card>
      ) : null}

      {tab === "seo" ? (
        audit ? (
          <div className="grid gap-6">
            <ul className="grid gap-4 sm:grid-cols-3">
              <li>
                <KpiTile label="SEO health" value={`${audit.score}/100`} note={seoBand(audit.score).label} />
              </li>
              <li>
                <KpiTile label="Critical issues" value={String(audit.counts.critical)} note="Fix these first" />
              </li>
              <li>
                <KpiTile label="Warnings" value={String(audit.counts.warning)} />
              </li>
            </ul>
            <Card>
              <EmptyState
                title="The full picture is in the SEO hub"
                description="Every check, page titles and descriptions, redirects and the addresses visitors hit that don’t exist."
                action={
                  <Link href="/admin/seo" className={buttonClasses("secondary")}>
                    <SearchCheck aria-hidden="true" /> Open SEO hub
                  </Link>
                }
              />
            </Card>
          </div>
        ) : (
          <Card>
            <EmptyState title="No access to SEO" description="Ask an admin if you need to see the site’s SEO health." />
          </Card>
        )
      ) : null}
    </>
  );
}
