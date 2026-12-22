import { Trash2 } from "lucide-react";
import { ActionButton } from "@/components/admin/row-actions";
import { deletePaymentAction } from "@/app/admin/(shell)/invoices/actions";
import { paymentMethodLabels } from "@/config/billing";
import { formatPounds } from "@/lib/billing";
import { formatDate } from "@/lib/utils";
import type { PaymentListProps } from "@/types/billing";

/** Money received against an invoice, newest first. A mistaken entry can be removed. */
export function PaymentList({ payments, canEdit }: PaymentListProps) {
  if (!payments.length) return <p className="text-sm text-ink-500">No payments yet.</p>;
  return (
    <ul className="divide-y divide-line">
      {payments.map((payment) => (
        <li key={payment.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
          <div className="min-w-0 flex-1">
            <p className="font-medium text-ink-950 tabular-nums">{formatPounds(payment.amount)}</p>
            <p className="text-xs text-ink-500">
              {formatDate(payment.paidOn)} · {paymentMethodLabels[payment.method]}
              {payment.reference ? ` · ${payment.reference}` : ""}
            </p>
            {payment.createdByName ? <p className="text-xs text-ink-400">Recorded by {payment.createdByName}</p> : null}
          </div>
          {canEdit ? (
            <ActionButton
              action={deletePaymentAction.bind(null, payment.id)}
              variant="ghost"
              size="sm"
              ariaLabel={`Remove the ${formatPounds(payment.amount)} payment`}
              confirm={{
                title: `Remove this ${formatPounds(payment.amount)} payment?`,
                body: "Only for a payment recorded by mistake. What is owed goes back up, and a paid invoice is unpaid again.",
                confirmLabel: "Remove",
              }}
            >
              <Trash2 aria-hidden="true" />
            </ActionButton>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
