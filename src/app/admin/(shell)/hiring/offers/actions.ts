"use server";

import { refresh } from "next/cache";
import { formObject, runAction } from "@/lib/actions";
import { requireAdmin } from "@/lib/session";
import { plural } from "@/lib/text";
import { parseId } from "@/lib/validations/actions";
import { declineSchema, offerSchema, offerVersionSchema, rejectionReasonSchema } from "@/lib/validations/hiring";
import { answerOffer, approveOffer, markHired, markOfferSent, saveOffer, undoHired } from "@/services/offers";
import type { ActionResult, ActionState } from "@/types/actions";

export async function saveOfferAction(applicationId: string, _state: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await saveOffer(actor, parseId(applicationId), offerSchema.parse(formObject(formData)));
    refresh();
    return { ok: true, message: "Offer saved. It now waits for approval." };
  });
}

/** `version` is when the offer on the screen last changed. */
export async function approveOfferAction(applicationId: string, version: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await approveOffer(actor, parseId(applicationId), offerVersionSchema.parse(version));
    return { ok: true, message: "Offer approved. HR can send it now." };
  });
}

export async function markOfferSentAction(applicationId: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await markOfferSent(actor, parseId(applicationId));
    return { ok: true, message: "Marked as sent." };
  });
}

export async function acceptOfferAction(applicationId: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await answerOffer(actor, parseId(applicationId), "accepted", null);
    return { ok: true, message: "Marked as accepted. Mark them as hired when they join." };
  });
}

export async function declineOfferAction(applicationId: string, _state: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await answerOffer(actor, parseId(applicationId), "declined", declineSchema.parse(formObject(formData)).reason);
    refresh();
    return { ok: true, message: "Marked as declined." };
  });
}

export async function markHiredAction(applicationId: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const { name, jobTitle, left } = await markHired(actor, parseId(applicationId));
    const next = left === null ? "" : left === 0 ? ` All positions for ${jobTitle} are filled, so you can close the job.` : ` ${plural(left, "position")} left for ${jobTitle}.`;
    return { ok: true, message: `${name} is hired.${next}` };
  });
}

export async function undoHiredAction(applicationId: string, _state: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await undoHired(actor, parseId(applicationId), rejectionReasonSchema.parse(formObject(formData)).reason);
    refresh();
    return { ok: true, message: "Back to “Offer accepted”. The position is open again." };
  });
}
