import { BellRing, CircleCheck, Send } from "lucide-react";
import { markInvoicePaidAction, remindInvoiceAction, sendInvoiceAction } from "@/app/admin/(shell)/invoices/actions";
import { DataTable, RecordCell, RunAction, TableActions } from "@/components/admin/data-table";
import { Badge } from "@/components/ui/Badge";
import { invoiceStateLabels, invoiceStateTones } from "@/config/billing";
import { formatPounds } from "@/lib/billing";
import { formatDate } from "@/lib/utils";
import type { DataTableColumn } from "@/types/admin";
import type { InvoiceRowAccess, InvoicesTableProps } from "@/types/billing";
import type { Invoice } from "@/types/models/billing";

/**
 * Invoices as a table: number, customer, total, what is still owed, state and due date. Rows open the invoice.
 * With `access` each row also gets the next step: send a draft, remind about a sent one, or mark it paid.
 */
export function InvoicesTable({ invoices, title, empty, filters, footer, serverPage, hideCustomer, access }: InvoicesTableProps) {
  const columns: DataTableColumn<Invoice>[] = [
    {
      key: "invoice",
      header: "Invoice",
      sortValue: (invoice) => invoice.number,
      cell: (invoice) => (
        <RecordCell title={invoice.number} subtitle={`Issued ${formatDate(invoice.issueDate)}`} href={`/admin/invoices/${invoice.id}`} />
      ),
    },
    ...(hideCustomer
      ? []
      : [
          {
            key: "customer",
            header: "Client",
            hideBelow: "md" as const,
            sortValue: (invoice: Invoice) => invoice.customer.name,
            cell: (invoice: Invoice) => (
              <span className="grid">
                <span className="text-ink-900">{invoice.customer.name}</span>
                {invoice.customer.company ? <span className="text-xs text-ink-500">{invoice.customer.company}</span> : null}
              </span>
            ),
          },
        ]),
    {
      key: "total",
      header: "Total",
      align: "right",
      cellClassName: "tabular-nums text-ink-900",
      sortValue: (invoice) => invoice.totals.total,
      cell: (invoice) => formatPounds(invoice.totals.total),
    },
    {
      key: "balance",
      header: "Owed",
      align: "right",
      hideBelow: "md",
      cellClassName: "tabular-nums",
      sortValue: (invoice) => invoice.balance,
      cell: (invoice) => (invoice.balance ? formatPounds(invoice.balance) : <span className="text-ink-400">—</span>),
    },
    {
      key: "status",
      header: "Status",
      sortValue: (invoice) => invoice.state,
      cell: (invoice) => (
        <Badge tone={invoiceStateTones[invoice.state]} dot>
          {invoiceStateLabels[invoice.state]}
        </Badge>
      ),
    },
    {
      key: "due",
      header: "Due",
      hideBelow: "lg",
      cellClassName: "whitespace-nowrap text-ink-500",
      sortValue: (invoice) => invoice.dueDate,
      cell: (invoice) => formatDate(invoice.dueDate),
    },
  ];

  return (
    <DataTable
      caption="Invoices"
      title={title}
      rows={invoices}
      rowKey={(invoice) => invoice.id}
      searchText={(invoice) => `${invoice.number} ${invoice.customer.name} ${invoice.customer.company ?? ""}`}
      serverPage={serverPage}
      filters={filters}
      empty={empty}
      footer={footer}
      columns={columns}
      actions={access ? (invoice) => <InvoiceRowActions invoice={invoice} access={access} /> : undefined}
    />
  );
}

function InvoiceRowActions({ invoice, access }: { invoice: Invoice; access: InvoiceRowAccess }) {
  return (
    <TableActions label={invoice.number}>
      {access.send && invoice.status === "draft" ? (
        <RunAction action={sendInvoiceAction.bind(null, invoice.id)} label={`Send ${invoice.number}`} tooltip="Send">
          <Send aria-hidden="true" />
        </RunAction>
      ) : null}
      {access.send && invoice.status === "sent" && invoice.customer.email ? (
        <RunAction action={remindInvoiceAction.bind(null, invoice.id)} label={`Send a reminder for ${invoice.number}`} tooltip="Send reminder">
          <BellRing aria-hidden="true" />
        </RunAction>
      ) : null}
      {access.markPaid && invoice.status === "sent" && invoice.balance > 0 ? (
        <RunAction action={markInvoicePaidAction.bind(null, invoice.id)} label={`Mark ${invoice.number} as paid`} tooltip="Mark as paid">
          <CircleCheck aria-hidden="true" />
        </RunAction>
      ) : null}
    </TableActions>
  );
}
