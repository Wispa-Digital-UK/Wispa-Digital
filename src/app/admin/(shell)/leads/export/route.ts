import { leadPriorityLabels, leadSourceLabels, leadStages } from "@/config/crm";
import { exportCsv } from "@/lib/csv";
import { formatWithZone } from "@/lib/dates";
import { leadFiltersSchema } from "@/lib/validations/crm";
import { exportLeads } from "@/services/leads";
import type { Lead } from "@/types/models/crm";
import type { CsvColumn } from "@/types/services";

const columns: CsvColumn<Lead>[] = [
  { label: "Name", value: (lead) => lead.name },
  { label: "Company", value: (lead) => lead.company },
  { label: "Email", value: (lead) => lead.email },
  { label: "Phone", value: (lead) => lead.phone },
  { label: "Stage", value: (lead) => leadStages[lead.stage].label },
  { label: "Priority", value: (lead) => leadPriorityLabels[lead.priority] },
  { label: "Source", value: (lead) => leadSourceLabels[lead.source] },
  { label: "Budget (GBP)", value: (lead) => lead.budget },
  { label: "Owner", value: (lead) => lead.assignedToName },
  { label: "Next follow-up", value: (lead) => (lead.nextFollowUp ? formatWithZone(lead.nextFollowUp) : "") },
  { label: "Client", value: (lead) => lead.clientName },
  { label: "Added", value: (lead) => formatWithZone(lead.createdAt) },
  { label: "Details", value: (lead) => lead.details },
];

/** The leads the current filters match, as a CSV file. */
export async function GET(request: Request) {
  const filters = leadFiltersSchema.parse(Object.fromEntries(new URL(request.url).searchParams));
  return exportCsv("leads:export", "leads", columns, (actor) => exportLeads(actor, filters));
}
