"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { formObject, runAction } from "@/lib/actions";
import { requireAdmin } from "@/lib/session";
import { parseId } from "@/lib/validations/actions";
import { clientContactSchema, clientSchema, noteSchema } from "@/lib/validations/crm";
import { portalInviteSchema, portalUserStatusSchema, teamRequestRejectSchema } from "@/lib/validations/portal";
import { portalPermissionsSchema } from "@/lib/validations/projects";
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
import { invitePortalUser, removePortalUser, resendPortalInvite, setPortalUserStatus } from "@/services/portal-access";
import { approveTeamRequest, rejectTeamRequest } from "@/services/team-requests";
import type { ActionResult, ActionState } from "@/types/actions";
import type { InviteResult } from "@/types/services";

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

// --- Portal access -------------------------------------------------------------
// Each service call checks "clients:edit" and that the login belongs to the client.

const inviteMessage = (invite: InviteResult) =>
  invite.emailed ? `Link emailed to ${invite.email}.` : `Link ready. Email isn’t set up, so copy it below and send it to ${invite.email}.`;

export async function invitePortalUserAction(clientId: string, _prev: ActionState<InviteResult>, formData: FormData): Promise<ActionResult<InviteResult>> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const invite = await invitePortalUser(actor, parseId(clientId), portalInviteSchema.parse(formObject(formData)));
    refresh();
    return { ok: true, message: inviteMessage(invite), data: invite };
  });
}

export async function resendPortalInviteAction(clientId: string, userId: string): Promise<ActionResult<InviteResult>> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const invite = await resendPortalInvite(actor, parseId(clientId), parseId(userId));
    refresh();
    return { ok: true, message: inviteMessage(invite), data: invite };
  });
}

export async function setPortalUserStatusAction(clientId: string, userId: string, status: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const input = portalUserStatusSchema.parse({ userId, status });
    await setPortalUserStatus(actor, parseId(clientId), input.userId, input.status);
    return { ok: true, message: input.status === "suspended" ? "Portal access suspended. They’ve been signed out." : "They can sign in to the portal again." };
  });
}

export async function removePortalUserAction(clientId: string, userId: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await removePortalUser(actor, parseId(clientId), parseId(userId));
    return { ok: true, message: "Portal access removed." };
  });
}

// --- Team member requests --------------------------------------------------------

export async function approveTeamRequestAction(id: string, _prev: ActionState<InviteResult>, formData: FormData): Promise<ActionResult<InviteResult>> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const permissions = portalPermissionsSchema.parse(formData.getAll("permissions"));
    const invite = await approveTeamRequest(actor, parseId(id), permissions);
    refresh();
    return { ok: true, message: `Approved. ${inviteMessage(invite)}`, data: invite };
  });
}

export async function rejectTeamRequestAction(id: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const { reason } = teamRequestRejectSchema.parse(formObject(formData));
    await rejectTeamRequest(actor, parseId(id), reason);
    refresh();
    return { ok: true, message: "Request declined. The client can see your reason." };
  });
}
