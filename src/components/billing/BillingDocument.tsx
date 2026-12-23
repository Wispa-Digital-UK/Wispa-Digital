import { formatPounds, lineAmount } from "@/lib/billing";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { BillingDocumentProps } from "@/types/billing";

/**
 * A proposal or invoice as the customer sees it: always paper-white, in the admin and on the public
 * link, and laid out to print (or save as PDF) on A4.
 */
export function BillingDocument({ heading, number, title, sender, customer, dates, items, totals, notes, terms, stamp, paid, className }: BillingDocumentProps) {
  return (
    <article
      className={cn(
        "relative overflow-hidden rounded-2xl bg-white p-6 text-slate-900 shadow-[0_24px_60px_-30px_rgb(4_7_12/0.55)] ring-1 ring-slate-200 sm:p-10",
        "print:rounded-none print:p-0 print:shadow-none print:ring-0",
        className,
      )}
    >
      {stamp ? (
        <p
          className={cn(
            "absolute top-6 right-6 rotate-6 rounded-md border-2 px-3 py-1 text-sm font-bold tracking-[0.12em] uppercase sm:top-10 sm:right-10",
            stamp.tone === "success" ? "border-emerald-600 text-emerald-700" : stamp.tone === "danger" ? "border-red-600 text-red-700" : "border-slate-400 text-slate-500",
          )}
        >
          {stamp.label}
        </p>
      ) : null}

      <header className="flex flex-wrap justify-between gap-6 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] text-slate-500 uppercase">{heading}</p>
          <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-slate-950">{number}</h2>
          {title ? <p className="mt-1 max-w-md text-[15px] text-slate-700">{title}</p> : null}
        </div>
        <div className="text-right text-[13px] leading-5 text-slate-600">
          <p className="font-semibold text-slate-900">{sender.name}</p>
          {sender.address ? <p className="whitespace-pre-line">{sender.address}</p> : null}
          <p>{sender.email}</p>
          {sender.phone ? <p>{sender.phone}</p> : null}
        </div>
      </header>

      <div className="grid gap-6 py-6 sm:grid-cols-2">
        <div className="text-[13px] leading-5">
          <p className="text-xs font-semibold tracking-[0.1em] text-slate-500 uppercase">For</p>
          <p className="mt-1 text-[15px] font-semibold text-slate-950">{customer.name}</p>
          {customer.company ? <p className="text-slate-700">{customer.company}</p> : null}
          {customer.email ? <p className="text-slate-600">{customer.email}</p> : null}
        </div>
        <dl className="grid content-start gap-1 text-[13px] sm:justify-items-end">
          {dates.map((date) => (
            <div key={date.label} className="flex gap-2">
              <dt className="text-slate-500">{date.label}</dt>
              <dd className="font-medium text-slate-900">{formatDate(date.value)}</dd>
            </div>
          ))}
        </dl>
      </div>

      <table className="w-full text-left text-[13px]">
        <caption className="sr-only">Work and prices</caption>
        <thead className="border-y border-slate-200 text-[11px] font-semibold tracking-[0.08em] text-slate-500 uppercase">
          <tr>
            <th scope="col" className="w-[55%] py-2.5 pr-3">Work</th>
            <th scope="col" className="w-[10%] px-3 py-2.5 text-right">Qty</th>
            <th scope="col" className="w-[17%] px-3 py-2.5 text-right">Price</th>
            <th scope="col" className="w-[18%] py-2.5 pl-3 text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, index) => (
            <tr key={index} className="border-b border-slate-100 align-top">
              <td className="py-3 pr-3 text-slate-900">{item.description}</td>
              <td className="px-3 py-3 text-right text-slate-700 tabular-nums">{item.quantity}</td>
              <td className="px-3 py-3 text-right text-slate-700 tabular-nums">{formatPounds(item.unitPrice)}</td>
              <td className="py-3 pl-3 text-right font-medium text-slate-900 tabular-nums">{formatPounds(lineAmount(item))}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="mt-5 ml-auto grid max-w-xs gap-1.5 text-[13px]">
        <div className="flex justify-between gap-6">
          <dt className="text-slate-500">Subtotal</dt>
          <dd className="tabular-nums">{formatPounds(totals.subtotal)}</dd>
        </div>
        {totals.discount ? (
          <div className="flex justify-between gap-6">
            <dt className="text-slate-500">Discount</dt>
            <dd className="tabular-nums">−{formatPounds(totals.discount)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between gap-6">
          <dt className="text-slate-500">VAT {totals.taxRate}%</dt>
          <dd className="tabular-nums">{formatPounds(totals.tax)}</dd>
        </div>
        <div className="mt-1 flex items-baseline justify-between gap-6 border-t border-slate-200 pt-2">
          <dt className="font-semibold text-slate-950">Total</dt>
          <dd className="font-display text-xl font-semibold text-slate-950 tabular-nums">{formatPounds(totals.total)}</dd>
        </div>
        {paid ? (
          <>
            <div className="flex justify-between gap-6">
              <dt className="text-slate-500">Paid</dt>
              <dd className="tabular-nums">−{formatPounds(paid.amountPaid)}</dd>
            </div>
            <div className="flex justify-between gap-6 font-semibold">
              <dt>Balance due</dt>
              <dd className="tabular-nums">{formatPounds(paid.balance)}</dd>
            </div>
          </>
        ) : null}
      </dl>

      {notes || terms ? (
        <div className="mt-8 grid gap-5 border-t border-slate-200 pt-6 text-[13px] leading-6 text-slate-700 sm:grid-cols-2">
          {notes ? (
            <section>
              <h3 className="text-xs font-semibold tracking-[0.1em] text-slate-500 uppercase">Notes</h3>
              <p className="mt-1 whitespace-pre-line">{notes}</p>
            </section>
          ) : null}
          {terms ? (
            <section>
              <h3 className="text-xs font-semibold tracking-[0.1em] text-slate-500 uppercase">Terms</h3>
              <p className="mt-1 whitespace-pre-line">{terms}</p>
            </section>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
