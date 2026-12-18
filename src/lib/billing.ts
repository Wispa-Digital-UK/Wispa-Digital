/* Money maths for proposals and invoices. Pure, so the builder's live totals and the saved ones match. */
import type { BillingTotals, InvoiceStatus, LineItem } from "@/types/models/billing";

/** Rounds to the penny. */
export const roundMoney = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export const lineAmount = (item: LineItem) => roundMoney(item.quantity * item.unitPrice);

/**
 * Totals for a set of lines. The discount comes off before tax and never takes the subtotal below zero.
 */
export function priceLines(items: LineItem[], discount: number, taxRate: number): BillingTotals {
  const subtotal = roundMoney(items.reduce((sum, item) => sum + lineAmount(item), 0));
  const applied = roundMoney(Math.min(Math.max(discount, 0), subtotal));
  const tax = roundMoney(((subtotal - applied) * taxRate) / 100);
  return { subtotal, discount: applied, taxRate, tax, total: roundMoney(subtotal - applied + tax) };
}

/** What is still owed on an invoice: nothing once it is paid or cancelled. */
export function balanceOf(status: InvoiceStatus, total: number, amountPaid: number): number {
  if (status === "paid" || status === "cancelled") return 0;
  return roundMoney(Math.max(total - amountPaid, 0));
}

const poundsFormatter = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });

/** Pounds and pence, e.g. "£2,844.00", for documents and payments. */
export const formatPounds = (value: number) => poundsFormatter.format(value);

/** yyyy-mm-dd `days` from `from` (today by default), for date inputs. */
export function isoDateIn(days: number, from = new Date()): string {
  const date = new Date(from);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}
