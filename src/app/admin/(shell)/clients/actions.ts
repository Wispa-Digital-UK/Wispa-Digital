"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { formObject, runAction } from "@/lib/actions";
import { requireAdmin } from "@/lib/session";
import { parseId } from "@/lib/validations/actions";
import { clientContactSchema, clientSchema, noteSchema } from "@/lib/validations/crm";
import {
  addClientContact,
  addClientNote,
  createClient,
  deleteClient,
  deleteClientContact,
  deleteClientNote,
  makePrimaryContact,
  updateClient,
} from "@/services/clients";
import type { ActionResult, ActionState } from "@/types/actions";

// Clients are private: no public paths to revalidate.

export async function createClientAction(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const id = await createClient(actor, clientSchema.parse(formObject(formData)));
    redirect(`/admin/clients/${id}`);
  });
}

export async function updateClientAction(id: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await updateClient(actor, parseId(id), clientSchema.parse(formObject(formData)));
    return { ok: true, message: "Client saved." };
  });
}

export async function deleteClientAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await deleteClient(actor, parseId(id));
    return { ok: true, message: "Client deleted." };
  });
}

export async function addClientNoteAction(id: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const { body } = noteSchema.parse({ body: formData.get("body") });
    await addClientNote(actor, parseId(id), body);
    return { ok: true, message: "Note added." };
  });
}

export async function deleteClientNoteAction(noteId: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await deleteClientNote(actor, parseId(noteId));
    return { ok: true, message: "Note deleted." };
  });
}

export async function addClientContactAction(id: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await addClientContact(actor, parseId(id), clientContactSchema.parse(formObject(formData)));
    refresh();
    return { ok: true, message: "Contact added." };
  });
}

export async function makePrimaryContactAction(contactId: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await makePrimaryContact(actor, parseId(contactId));
    return { ok: true, message: "Main contact changed." };
  });
}

export async function deleteClientContactAction(contactId: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await deleteClientContact(actor, parseId(contactId));
    return { ok: true, message: "Contact removed." };
  });
}
