"use server";

import { redirect } from "next/navigation";
import { formObject, runAction } from "@/lib/actions";
import { requireAdmin } from "@/lib/session";
import { parseId } from "@/lib/validations/actions";
import { assigneeSchema, followUpSchema, leadPrioritySchema, leadSchema, leadStageSchema, noteSchema } from "@/lib/validations/crm";
import { addLeadNote, changeLead, convertLeadToClient, createLead, deleteLead, deleteLeadNote, getLeadDetail, updateLead } from "@/services/leads";
import type { ActionResult, ActionState } from "@/types/actions";
import type { LeadDetail } from "@/types/services";

// Leads are private: no public paths to revalidate.

/** The lead drawer's notes and history, read when it opens so opening one never re-renders the board. */
export async function loadLeadAction(id: string): Promise<LeadDetail | null> {
  const actor = await requireAdmin();
  return getLeadDetail(actor, parseId(id));
}

export async function createLeadAction(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const lead = await createLead(actor, leadSchema.parse(formObject(formData)));
    redirect(`/admin/leads?open=${lead.id}`);
  });
}

export async function updateLeadAction(id: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await updateLead(actor, parseId(id), leadSchema.parse(formObject(formData)));
    return { ok: true, message: "Lead saved." };
  });
}

export async function setLeadStageAction(id: string, stage: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await changeLead(actor, parseId(id), { field: "stage", value: leadStageSchema.parse(stage) });
    return { ok: true };
  });
}

export async function setLeadPriorityAction(id: string, priority: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await changeLead(actor, parseId(id), { field: "priority", value: leadPrioritySchema.parse(priority) });
    return { ok: true, message: "Priority updated." };
  });
}

export async function assignLeadAction(id: string, userId: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await changeLead(actor, parseId(id), { field: "assignedTo", value: assigneeSchema.parse(userId) });
    return { ok: true, message: "Lead reassigned." };
  });
}

/** `when` is an ISO date from the browser, or empty to clear the follow-up. */
export async function setLeadFollowUpAction(id: string, when: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await changeLead(actor, parseId(id), { field: "nextFollowUp", value: followUpSchema.parse(when ?? "") });
    return { ok: true, message: when ? "Follow-up scheduled." : "Follow-up cleared." };
  });
}

export async function addLeadNoteAction(id: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const { body } = noteSchema.parse({ body: formData.get("body") });
    await addLeadNote(actor, parseId(id), body);
    return { ok: true, message: "Note added." };
  });
}

export async function deleteLeadNoteAction(noteId: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await deleteLeadNote(actor, parseId(noteId));
    return { ok: true, message: "Note deleted." };
  });
}

export async function convertLeadAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await convertLeadToClient(actor, parseId(id));
    return { ok: true, message: "Converted to a client and marked as won." };
  });
}

export async function deleteLeadAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await deleteLead(actor, parseId(id));
    return { ok: true, message: "Lead deleted." };
  });
}
