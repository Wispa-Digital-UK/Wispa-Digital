import { proposalStateLabels } from "@/config/billing";
import { exportCsv } from "@/lib/csv";
import { formatDateTime } from "@/lib/utils";
import { proposalFiltersSchema } from "@/lib/validations/billing";
import { exportProposals } from "@/services/proposals";
import type { Proposal } from "@/types/models/billing";
import type { CsvColumn } from "@/types/services";

const columns: CsvColumn<Proposal>[] = [
  { label: "Number", value: (proposal) => proposal.number },
  { label: "Title", value: (proposal) => proposal.title },
  { label: "Customer", value: (proposal) => proposal.customer.name },
  { label: "Company", value: (proposal) => proposal.customer.company },
  { label: "Email", value: (proposal) => proposal.customer.email },
  { label: "Status", value: (proposal) => proposalStateLabels[proposal.state] },
  { label: "Subtotal (GBP)", value: (proposal) => proposal.totals.subtotal },
  { label: "Discount (GBP)", value: (proposal) => proposal.totals.discount },
  { label: "VAT (GBP)", value: (proposal) => proposal.totals.tax },
  { label: "Total (GBP)", value: (proposal) => proposal.totals.total },
  { label: "Valid until", value: (proposal) => proposal.validUntil },
  { label: "Sent", value: (proposal) => (proposal.sentAt ? formatDateTime(proposal.sentAt) : "") },
  { label: "Answered", value: (proposal) => (proposal.respondedAt ? formatDateTime(proposal.respondedAt) : "") },
  { label: "Created", value: (proposal) => formatDateTime(proposal.createdAt) },
];

/** The proposals the current filters match, as a CSV file. */
export async function GET(request: Request) {
  const filters = proposalFiltersSchema.parse(Object.fromEntries(new URL(request.url).searchParams));
  return exportCsv("proposals:export", "proposals", columns, (actor) => exportProposals(actor, filters));
}
