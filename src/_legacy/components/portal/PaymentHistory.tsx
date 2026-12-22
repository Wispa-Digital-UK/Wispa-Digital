import { EmptyState } from "@/components/ui/EmptyState";
import { paymentMethodLabels } from "@/config/billing";
import { formatPounds } from "@/lib/billing";
import { formatDate } from "@/lib/utils";
import type { PaymentHistoryProps } from "@/types/portal";

/** Money received against an invoice, newest first. */
export function PaymentHistory({ payments }: PaymentHistoryProps) {
  if (payments.length === 0) return <EmptyState title="No payments yet" description="Payments show here once we've received them." />;
  return (
    <ul className="divide-y divide-line">
      {payments.map((payment, index) => (
        <li key={`${payment.paidOn}-${index}`} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
          <div>
            <p className="text-[14px] font-medium text-ink-950">{formatDate(payment.paidOn)}</p>
            <p className="text-xs text-ink-500">
              {paymentMethodLabels[payment.method]}
              {payment.reference ? ` · Ref ${payment.reference}` : ""}
            </p>
          </div>
          <p className="text-[14px] font-semibold text-success-700 tabular-nums">{formatPounds(payment.amount)}</p>
        </li>
      ))}
    </ul>
  );
}
