import { clientHealthLabels, clientStatusLabels } from "@/config/crm";
import { exportCsv } from "@/lib/csv";
import { formatDateTime } from "@/lib/utils";
import { clientFiltersSchema } from "@/lib/validations/crm";
import { exportClients } from "@/services/clients";
import type { Client } from "@/types/models/crm";
import type { CsvColumn } from "@/types/services";

const columns: CsvColumn<Client>[] = [
  { label: "Name", value: (client) => client.name },
  { label: "Company", value: (client) => client.company },
  { label: "Email", value: (client) => client.email },
  { label: "Phone", value: (client) => client.phone },
  { label: "Status", value: (client) => clientStatusLabels[client.status] },
  { label: "Health", value: (client) => clientHealthLabels[client.health] },
  { label: "Leads", value: (client) => client.leadCount },
  { label: "Won value (GBP)", value: (client) => client.wonValue },
  { label: "Projects", value: (client) => client.projectCount },
  { label: "Running projects", value: (client) => client.runningProjects },
  { label: "Website", value: (client) => client.website },
  { label: "Address", value: (client) => client.address },
  { label: "Added", value: (client) => formatDateTime(client.createdAt) },
];

/** The clients the current filters match, as a CSV file. */
export async function GET(request: Request) {
  const filters = clientFiltersSchema.parse(Object.fromEntries(new URL(request.url).searchParams));
  return exportCsv("clients:export", "clients", columns, (actor) => exportClients(actor, filters));
}
