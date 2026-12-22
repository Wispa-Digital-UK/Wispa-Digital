import { BellRing, Ban, Pencil, Send, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ActivityTimeline } from "@/components/admin/activity/ActivityTimeline";
import { BillingStatusCard } from "@/components/admin/billing/BillingStatusCard";
import { CopyLinkField } from "@/components/admin/billing/CopyLinkField";
import { DateList } from "@/components/admin/billing/DateList";
import { EmailHistory } from "@/components/admin/email/EmailHistory";
import { PaymentForm } from "@/components/admin/billing/PaymentForm";
import { PaymentList } from "@/components/admin/billing/PaymentList";
import { ActionButton } from "@/components/admin/row-actions";
import { BillingDocument } from "@/components/billing/BillingDocument";
import { PrintButton } from "@/components/billing/PrintButton";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { invoiceStateLabels, invoiceStateTones } from "@/config/billing";
import { formatPounds } from "@/lib/billing";
import { invoiceLink } from "@/lib/billing-links";
import { can } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { buttonClasses } from "@/lib/ui-classes";
import { formatDate } from "@/lib/utils";
import { idSchema } from "@/lib/validations/common";
import { listEmails } from "@/services/emails";
import { getInvoiceDetail } from "@/services/invoices";
import { getBillingSender } from "@/services/site-settings";
import type { Invoice } from "@/types/models/billing";
import { cancelInvoiceAction, deleteInvoiceAction, remindInvoiceAction, sendInvoiceAction } from "../actions";

export const metadata: Metadata = { title: "Invoice" };

function statusHint(invoice: Invoice): string {
  switch (invoice.state) {
    case "draft":
      return "Only your team can see it. Send it when it’s ready.";
    case "sent":
      return invoice.amountPaid
        ? `Part paid: ${formatPounds(invoice.balance)} still owed, due ${formatDate(invoice.dueDate)}.`
        : `Waiting for payment, due ${formatDate(invoice.dueDate)}.`;
    case "overdue":
      return `${formatPounds(invoice.balance)} was due on ${formatDate(invoice.dueDate)}. Send a reminder, or record the payment if it has come in.`;
    case "paid":
      return "Paid in full. Nothing more to do.";
    case "cancelled":
      return "Cancelled. It stays in your records with its number.";
  }
}

export default async function InvoicePage({ params }: PageProps<"/admin/invoices/[id]">) {
  const actor = await requirePermission("invoices:view");
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const [detail, sender, emails] = await Promise.all([getInvoiceDetail(actor, id), getBillingSender(), listEmails(actor, { kind: "invoice", id }, 10)]);
  if (!detail) notFound();
  const { invoice, payments, activity } = detail;

  const canEdit = can(actor, "invoices:edit");
  const open = invoice.status === "draft" || invoice.status === "sent";
  const editable = canEdit && open && invoice.amountPaid === 0;
  const stamp =
    invoice.state === "paid" || invoice.state === "overdue" || invoice.state === "cancelled"
      ? { label: invoiceStateLabels[invoice.state], tone: invoiceStateTones[invoice.state] }
      : null;

  return (
    <>
      <div className="print:hidden">
        <AdminPageHeader
          title={invoice.number}
          description={invoice.customer.company ? `${invoice.customer.name} · ${invoice.customer.company}` : invoice.customer.name}
          back={{ href: "/admin/invoices", label: "Invoices" }}
          actions={
            <>
              <PrintButton />
              {editable ? (
                <Link href={`/admin/invoices/${id}/edit`} className={buttonClasses("secondary")}>
                  <Pencil aria-hidden="true" /> Edit
                </Link>
              ) : null}
              {canEdit && invoice.state === "overdue" ? (
                <ActionButton action={remindInvoiceAction.bind(null, id)} size="md">
                  <BellRing aria-hidden="true" /> Send reminder
                </ActionButton>
              ) : null}
              {canEdit && open ? (
                <ActionButton action={sendInvoiceAction.bind(null, id)} variant={invoice.status === "draft" ? "primary" : "secondary"} size="md">
                  <Send aria-hidden="true" /> {invoice.status === "draft" ? "Send to client" : "Send again"}
                </ActionButton>
              ) : null}
            </>
          }
        />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px] print:block">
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

        <aside className="grid gap-4 print:hidden" aria-label="About this invoice">
          <BillingStatusCard label={invoiceStateLabels[invoice.state]} tone={invoiceStateTones[invoice.state]} hint={statusHint(invoice)}>
            <DateList
              dates={[
                { label: "Sent", value: invoice.sentAt },
                { label: "Last reminder", value: invoice.lastReminderAt },
                { label: "Paid", value: invoice.paidAt },
              ]}
            />
          </BillingStatusCard>

          <Card>
            <CardHeader
              title="Payments"
              description={`${formatPounds(invoice.amountPaid)} of ${formatPounds(invoice.totals.total)} received.`}
            />
            <CardBody className="space-y-5">
              <PaymentList payments={payments} canEdit={canEdit} />
              {canEdit && open && invoice.balance > 0 ? (
                <div className="border-t border-line pt-5">
                  <PaymentForm invoiceId={id} balance={invoice.balance} />
                </div>
              ) : null}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Client link" description="They can read and print the invoice here. No sign-in needed." />
            <CardBody>
              {invoice.status === "draft" ? (
                <p className="text-sm text-ink-500">The link starts working once you send the invoice.</p>
              ) : (
                <CopyLinkField link={invoiceLink(invoice.publicToken)} label="Invoice link" hint="Anyone with the link can see the invoice." />
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Client" />
            <CardBody className="space-y-2 text-sm">
              <p className="font-medium text-ink-950">{invoice.customer.name}</p>
              {invoice.customer.email ? <p className="text-ink-600">{invoice.customer.email}</p> : <p className="text-ink-500">No email address: send the link yourself.</p>}
              <div className="flex flex-wrap gap-2 pt-1">
                {can(actor, "clients:view") ? (
                  <Link href={`/admin/clients/${invoice.clientId}`} className={buttonClasses("secondary", "sm")}>
                    Open client
                  </Link>
                ) : null}
                {invoice.proposalId && can(actor, "proposals:view") ? (
                  <Link href={`/admin/proposals/${invoice.proposalId}`} className={buttonClasses("secondary", "sm")}>
                    Open {invoice.proposalNumber}
                  </Link>
                ) : null}
              </div>
            </CardBody>
          </Card>

          {canEdit && open ? (
            <Card>
              <CardBody className="flex flex-wrap gap-2">
                <ActionButton
                  action={cancelInvoiceAction.bind(null, id)}
                  size="sm"
                  variant="ghost"
                  confirm={{
                    title: `Cancel ${invoice.number}?`,
                    body: "It stays in your records with its number but no longer counts as owed. This can’t be undone.",
                    confirmLabel: "Cancel invoice",
                  }}
                >
                  <Ban aria-hidden="true" /> Cancel invoice
                </ActionButton>
                {invoice.status === "draft" && invoice.amountPaid === 0 && can(actor, "invoices:delete") ? (
                  <ActionButton
                    action={deleteInvoiceAction.bind(null, id)}
                    size="sm"
                    variant="ghost"
                    redirectTo="/admin/invoices"
                    confirm={{ title: `Delete draft ${invoice.number}?`, body: "The draft is removed for good.", confirmLabel: "Delete" }}
                  >
                    <Trash2 aria-hidden="true" /> Delete draft
                  </ActionButton>
                ) : null}
              </CardBody>
            </Card>
          ) : null}

          {emails.length ? (
            <Card>
              <CardHeader title="Emails" description="Sent from the admin, newest first" />
              <CardBody>
                <EmailHistory emails={emails} />
              </CardBody>
            </Card>
          ) : null}
          <Card>
            <CardHeader title="History" />
            <CardBody>
              <ActivityTimeline entries={activity} empty="Nothing has happened yet." />
            </CardBody>
          </Card>
        </aside>
      </div>
    </>
  );
}
