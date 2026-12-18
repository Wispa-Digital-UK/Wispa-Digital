"use server";

import { redirect } from "next/navigation";
import { formObject, runAction } from "@/lib/actions";
import { sentMessage } from "@/lib/send-result";
import { requireAdmin } from "@/lib/session";
import { parseId } from "@/lib/validations/actions";
import { proposalSchema } from "@/lib/validations/billing";
import { createInvoiceFromProposal } from "@/services/invoices";
import { createProposal, deleteProposal, duplicateProposal, sendProposal, updateProposal } from "@/services/proposals";
import type { ActionResult, ActionState } from "@/types/actions";

// Proposal pages read the database per request; the public link has nothing cached to revalidate.

export async function createProposalAction(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const id = await createProposal(actor, proposalSchema.parse(formObject(formData)));
    redirect(`/admin/proposals/${id}`);
  });
}

export async function updateProposalAction(id: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await updateProposal(actor, parseId(id), proposalSchema.parse(formObject(formData)));
    return { ok: true, message: "Proposal saved." };
  });
}

export async function sendProposalAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const result = await sendProposal(actor, parseId(id));
    return { ok: true, message: sentMessage(result, "Proposal") };
  });
}

export async function duplicateProposalAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const copy = await duplicateProposal(actor, parseId(id));
    redirect(`/admin/proposals/${copy}/edit`);
  });
}

export async function deleteProposalAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await deleteProposal(actor, parseId(id));
    return { ok: true, message: "Proposal deleted." };
  });
}

export async function invoiceFromProposalAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const invoice = await createInvoiceFromProposal(actor, parseId(id));
    redirect(`/admin/invoices/${invoice}`);
  });
}
