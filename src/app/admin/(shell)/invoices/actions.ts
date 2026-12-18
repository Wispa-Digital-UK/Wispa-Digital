"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { formObject, runAction } from "@/lib/actions";
import { sentMessage } from "@/lib/send-result";
import { requireAdmin } from "@/lib/session";
import { parseId } from "@/lib/validations/actions";
import { invoiceSchema, paymentSchema } from "@/lib/validations/billing";
import {
  cancelInvoice,
  createInvoice,
  deleteInvoice,
  deletePayment,
  markInvoicePaid,
  recordPayment,
  sendInvoice,
  sendInvoiceReminder,
  updateInvoice,
} from "@/services/invoices";
import type { ActionResult, ActionState } from "@/types/actions";

// Invoice pages read the database per request; the public link has nothing cached to revalidate.

export async function createInvoiceAction(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const id = await createInvoice(actor, invoiceSchema.parse(formObject(formData)));
    redirect(`/admin/invoices/${id}`);
  });
}

export async function updateInvoiceAction(id: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await updateInvoice(actor, parseId(id), invoiceSchema.parse(formObject(formData)));
    return { ok: true, message: "Invoice saved." };
  });
}

export async function sendInvoiceAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const result = await sendInvoice(actor, parseId(id));
    return { ok: true, message: sentMessage(result, "Invoice") };
  });
}

export async function remindInvoiceAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const result = await sendInvoiceReminder(actor, parseId(id));
    if (result.emailed) return { ok: true, message: `Reminder emailed to ${result.to}.` };
    return {
      ok: false,
      message: result.to
        ? "Email isn’t set up yet, so no reminder went. Copy the invoice link and send it yourself."
        : "There’s no email address for this client. Add one on their page, or copy the link and send it yourself.",
    };
  });
}

export async function cancelInvoiceAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await cancelInvoice(actor, parseId(id));
    return { ok: true, message: "Invoice cancelled." };
  });
}

export async function deleteInvoiceAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await deleteInvoice(actor, parseId(id));
    return { ok: true, message: "Draft invoice deleted." };
  });
}

export async function recordPaymentAction(id: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await recordPayment(actor, parseId(id), paymentSchema.parse(formObject(formData)));
    refresh();
    return { ok: true, message: "Payment recorded." };
  });
}

export async function markInvoicePaidAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const number = await markInvoicePaid(actor, parseId(id));
    return { ok: true, message: `${number} marked as paid.` };
  });
}

export async function deletePaymentAction(paymentId: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await deletePayment(actor, parseId(paymentId));
    return { ok: true, message: "Payment removed." };
  });
}
