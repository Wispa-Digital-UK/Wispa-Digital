import { longMonth, resolveRange } from "@/lib/analytics";
import { exportCsv } from "@/lib/csv";
import { analyticsParamsSchema } from "@/lib/validations/analytics";
import { getAnalyticsReport } from "@/services/analytics";
import type { AnalyticsReport, ReportRow } from "@/types/analytics";
import type { CsvColumn } from "@/types/services";

const columns: CsvColumn<ReportRow>[] = [
  { label: "Section", value: (row) => row.section },
  { label: "Label", value: (row) => row.label },
  { label: "Value", value: (row) => row.value },
];

/** The whole report as one long table: headline numbers, then each chart's data. */
function reportRows({ range, leads, revenue, clients }: AnalyticsReport): ReportRow[] {
  return [
    { section: "Range", label: "From", value: range.from },
    { section: "Range", label: "To", value: range.to },
    { section: "Leads", label: "Added", value: leads.total },
    { section: "Leads", label: "Won", value: leads.wonCount },
    { section: "Leads", label: "Lost", value: leads.lostCount },
    { section: "Leads", label: "Win rate (%)", value: leads.winRate ?? "" },
    { section: "Leads", label: "Won budgets (GBP)", value: leads.wonValue },
    { section: "Revenue", label: "Received (GBP)", value: revenue.collectedTotal },
    { section: "Revenue", label: "Invoiced (GBP)", value: revenue.invoicedTotal },
    { section: "Revenue", label: "Invoices issued", value: revenue.invoiceCount },
    { section: "Clients", label: "New clients", value: clients.newClients },
    ...leads.funnel.map((step) => ({ section: "Funnel", label: step.label, value: step.count })),
    ...leads.bySource.map((item) => ({ section: "Leads by source", label: item.label, value: item.value })),
    ...revenue.byService.map((item) => ({ section: "Revenue by service (GBP)", label: item.label, value: item.value })),
    ...revenue.byMonth.map((month) => ({ section: "Revenue by month (GBP)", label: longMonth(month.month), value: month.value })),
    ...clients.byMonth.map((month) => ({ section: "New clients by month", label: longMonth(month.month), value: month.value })),
    ...leads.days.map((day, i) => ({ section: "Leads added per day", label: day, value: leads.created[i] })),
    ...leads.days.map((day, i) => ({ section: "Leads won per day", label: day, value: leads.won[i] })),
    ...revenue.days.map((day, i) => ({ section: "Received per day (GBP)", label: day, value: revenue.collected[i] })),
  ];
}

/** The analytics report for a range, as a CSV file. */
export async function GET(request: Request) {
  const params = analyticsParamsSchema.parse(Object.fromEntries(new URL(request.url).searchParams));
  const range = resolveRange(params.range, params.from, params.to, new Date().toISOString().slice(0, 10));
  return exportCsv("analytics:export", "analytics", columns, async (actor) => reportRows(await getAnalyticsReport(actor, range)));
}
