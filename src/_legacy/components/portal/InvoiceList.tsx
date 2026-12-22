import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { invoiceStateLabels, invoiceStateTones } from "@/config/billing";
import { formatPounds } from "@/lib/billing";
import { formatDate } from "@/lib/utils";
import type { InvoiceListProps } from "@/types/portal";

/** The client's invoices: number, dates, total, what's left and where each stands. Each opens its own page. */
export function InvoiceList({ invoices }: InvoiceListProps) {
  if (invoices.length === 0) {
    return <EmptyState title="No invoices yet" description="Invoices we send you show here with what's paid and what's still to pay." />;
  }
  return (
    <ul className="divide-y divide-line">
      {invoices.map((invoice) => (
        <li key={invoice.id}>
          <Link href={`/portal/invoices/${invoice.id}`} className="group flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4 transition-colors duration-150 hover:bg-paper/60">
            <div className="min-w-0 flex-1 basis-48">
              <p className="text-[14px] font-semibold text-ink-950">{invoice.number}</p>
              <p className="text-xs text-ink-500">
                Issued {formatDate(invoice.issueDate)} · Due {formatDate(invoice.dueDate)}
                {invoice.proposalNumber ? ` · For ${invoice.proposalNumber}` : ""}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[14px] font-semibold text-ink-950 tabular-nums">{formatPounds(invoice.total)}</p>
              <p className="text-xs text-ink-500 tabular-nums">{invoice.balance > 0 ? `${formatPounds(invoice.balance)} to pay` : "Nothing to pay"}</p>
            </div>
            <Badge tone={invoiceStateTones[invoice.state]} dot>
              {invoiceStateLabels[invoice.state]}
            </Badge>
            <ArrowUpRight className="size-4 text-ink-300 transition-colors group-hover:text-ink-600" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
