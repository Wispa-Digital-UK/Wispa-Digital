"use server";

import { redirect } from "next/navigation";
import { runAction } from "@/lib/actions";
import { requireAdmin } from "@/lib/session";
import { parseId } from "@/lib/validations/actions";
import { assigneeSchema, noteSchema } from "@/lib/validations/crm";
import { enquiryStatusSchema } from "@/lib/validations/inbox";
import { addEnquiryNote, assignEnquiry, deleteEnquiry, deleteEnquiryNote, setEnquiryStatus } from "@/services/enquiries";
import { convertEnquiryToLead } from "@/services/leads";
import type { ActionResult, ActionState } from "@/types/actions";

// Enquiries are private: no public paths to revalidate.

export async function setEnquiryStatusAction(id: string, status: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await setEnquiryStatus(actor, parseId(id), enquiryStatusSchema.parse(status));
    return { ok: true, message: "Status updated." };
  });
}

export async function assignEnquiryAction(id: string, userId: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await assignEnquiry(actor, parseId(id), assigneeSchema.parse(userId));
    return { ok: true, message: "Enquiry reassigned." };
  });
}

export async function addEnquiryNoteAction(id: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const { body } = noteSchema.parse({ body: formData.get("body") });
    await addEnquiryNote(actor, parseId(id), body);
    return { ok: true, message: "Note added." };
  });
}

export async function deleteEnquiryNoteAction(noteId: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await deleteEnquiryNote(actor, parseId(noteId));
    return { ok: true, message: "Note deleted." };
  });
}

/** Turns the enquiry into a lead and opens it on the pipeline. */
export async function convertEnquiryAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const leadId = await convertEnquiryToLead(actor, parseId(id));
    redirect(`/admin/leads?open=${leadId}`);
  });
}

export async function deleteEnquiryAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await deleteEnquiry(actor, parseId(id));
    return { ok: true, message: "Enquiry deleted." };
  });
}
