import { notFound } from "next/navigation";
import { BillingDocument } from "@/components/billing/BillingDocument";
import { PrintButton } from "@/components/billing/PrintButton";
import { RateLimited } from "@/components/billing/RateLimited";
import { invoiceStateLabels, invoiceStateTones } from "@/config/billing";
import { formatPounds } from "@/lib/billing";
import { clientIp, hashIp, takeToken } from "@/lib/rate-limit";
import { formatDate } from "@/lib/utils";
import { publicTokenSchema } from "@/lib/validations/billing";
import { getPublicInvoice } from "@/services/invoices";
import { getBillingSender } from "@/services/site-settings";
import type { PublicDocumentProps } from "@/types/billing";

/** An invoice as its client sees it from the link: the document, what is owed, and a print button. */
export async function PublicInvoice({ params }: PublicDocumentProps) {
  const { token } = await params;
  const parsed = publicTokenSchema.safeParse(token);
  if (!parsed.success) notFound();
  if (!takeToken(`invoice-page:${hashIp(await clientIp())}`, 60, 60_000)) return <RateLimited />;
  const [invoice, sender] = await Promise.all([getPublicInvoice(parsed.data), getBillingSender()]);
  if (!invoice) notFound();

  const stamp =
    invoice.state === "paid" || invoice.state === "overdue" || invoice.state === "cancelled"
      ? { label: invoiceStateLabels[invoice.state], tone: invoiceStateTones[invoice.state] }
      : null;

  return (
    <>
      <h1 className="sr-only">
        Invoice {invoice.number} from {sender.name}
      </h1>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <p className="text-sm text-slate-600">
          {invoice.state === "paid"
            ? "Paid in full. Thank you!"
            : invoice.state === "cancelled"
              ? "This invoice was cancelled. Nothing is owed on it."
              : `${formatPounds(invoice.balance)} due by ${formatDate(invoice.dueDate)}.`}
        </p>
        <PrintButton />
      </div>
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
        paid={invoice.amountPaid > 0 && invoice.status !== "paid" ? { amountPaid: invoice.amountPaid, balance: invoice.balance } : null}
      />
      <p className="mt-6 text-center text-sm text-slate-500 print:hidden">
        Questions about this invoice? Email{" "}
        <a href={`mailto:${sender.email}`} className="font-medium text-cyan-700 underline">
          {sender.email}
        </a>
        .
      </p>
    </>
  );
}
