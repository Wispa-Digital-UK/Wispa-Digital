import { invoiceStateLabels } from "@/config/billing";
import { exportCsv } from "@/lib/csv";
import { formatDateTime } from "@/lib/utils";
import { invoiceFiltersSchema } from "@/lib/validations/billing";
import { exportInvoices } from "@/services/invoices";
import type { Invoice } from "@/types/models/billing";
import type { CsvColumn } from "@/types/services";

const columns: CsvColumn<Invoice>[] = [
  { label: "Number", value: (invoice) => invoice.number },
  { label: "Client", value: (invoice) => invoice.customer.name },
  { label: "Company", value: (invoice) => invoice.customer.company },
  { label: "Email", value: (invoice) => invoice.customer.email },
  { label: "Status", value: (invoice) => invoiceStateLabels[invoice.state] },
  { label: "Issued", value: (invoice) => invoice.issueDate },
  { label: "Due", value: (invoice) => invoice.dueDate },
  { label: "Subtotal (GBP)", value: (invoice) => invoice.totals.subtotal },
  { label: "Discount (GBP)", value: (invoice) => invoice.totals.discount },
  { label: "VAT (GBP)", value: (invoice) => invoice.totals.tax },
  { label: "Total (GBP)", value: (invoice) => invoice.totals.total },
  { label: "Paid (GBP)", value: (invoice) => invoice.amountPaid },
  { label: "Owed (GBP)", value: (invoice) => invoice.balance },
  { label: "Proposal", value: (invoice) => invoice.proposalNumber },
  { label: "Paid on", value: (invoice) => (invoice.paidAt ? formatDateTime(invoice.paidAt) : "") },
];

/** The invoices the current filters match, as a CSV file. */
export async function GET(request: Request) {
  const filters = invoiceFiltersSchema.parse(Object.fromEntries(new URL(request.url).searchParams));
  return exportCsv("invoices:export", "invoices", columns, (actor) => exportInvoices(actor, filters));
}
