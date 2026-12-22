import { Printer } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BillingDocument } from "@/components/billing/BillingDocument";
import { PaymentHistory } from "@/components/portal/PaymentHistory";
import { PortalPageHeader } from "@/components/portal/PortalPageHeader";
import { Badge } from "@/components/ui/Badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { invoiceStateLabels, invoiceStateTones } from "@/config/billing";
import { formatPounds } from "@/lib/billing";
import { requirePortalPermission } from "@/lib/portal-auth";
import { buttonClasses } from "@/lib/ui-classes";
import { formatDate } from "@/lib/utils";
import { idSchema } from "@/lib/validations/common";
import { getClientInvoice } from "@/services/invoices";
import { getBillingSender } from "@/services/site-settings";

export const metadata: Metadata = { title: "Invoice" };

/** One of the client's invoices: the document, what's paid and what's left, and how to pay. Anyone else's is a 404. */
export default async function PortalInvoicePage({ params }: PageProps<"/portal/invoices/[id]">) {
  const [actor, { id }] = await Promise.all([requirePortalPermission("finance"), params]);
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) notFound();
  const [invoice, sender] = await Promise.all([getClientInvoice(actor, parsed.data), getBillingSender()]);
  if (!invoice) notFound();

  const stamp =
    invoice.state === "paid" || invoice.state === "overdue" || invoice.state === "cancelled"
      ? { label: invoiceStateLabels[invoice.state], tone: invoiceStateTones[invoice.state] }
      : null;

  return (
    <div className="space-y-6">
      <PortalPageHeader
        title={`Invoice ${invoice.number}`}
        back={{ href: "/portal/invoices", label: "Invoices" }}
        badge={
          <Badge tone={invoiceStateTones[invoice.state]} dot>
            {invoiceStateLabels[invoice.state]}
          </Badge>
        }
        actions={
          <a href={`/invoice/${invoice.publicToken}`} target="_blank" rel="noopener" className={buttonClasses("secondary")}>
            <Printer aria-hidden="true" /> Print or save as PDF
          </a>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <BillingDocument
          heading="Invoice"
          number={invoice.number}
          title={invoice.proposalNumber ? `For proposal ${invoice.proposalNumber}` : null}
          sender={sender}
          customer={invoice.customer}
          dates={[
            { label: "Issued", value: invoice.issueDate },
            { label: "Due", value: invoice.dueDate },
          ]}
          items={invoice.items}
          totals={invoice.totals}
          notes={invoice.notes}
          stamp={stamp}
          paid={invoice.amountPaid > 0 && invoice.state !== "paid" ? { amountPaid: invoice.amountPaid, balance: invoice.balance } : null}
        />

        <div className="space-y-6">
          <Card>
            <CardHeader title={invoice.balance > 0 ? "To pay" : "Payment"} />
            <CardBody className="space-y-3 text-sm leading-6 text-ink-600">
              {invoice.state === "cancelled" ? (
                <p>This invoice was cancelled. Nothing is owed on it.</p>
              ) : invoice.balance > 0 ? (
                <>
                  <p className="font-display text-2xl font-semibold text-ink-950 tabular-nums">{formatPounds(invoice.balance)}</p>
                  <p>
                    {invoice.state === "overdue" ? "Was due" : "Due"} by <span className="font-medium text-ink-950">{formatDate(invoice.dueDate)}</span>. Please pay by bank
                    transfer using the details on the invoice, with <span className="font-medium text-ink-950">{invoice.number}</span> as the reference.
                  </p>
                </>
              ) : (
                <p>Paid in full. Thank you!</p>
              )}
              <p>
                Questions? Email{" "}
                <a href={`mailto:${sender.email}`} className="font-medium text-accent-700 hover:underline">
                  {sender.email}
                </a>
                .
              </p>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Payments received" />
            <PaymentHistory payments={invoice.payments} />
          </Card>
        </div>
      </div>
    </div>
  );
}
