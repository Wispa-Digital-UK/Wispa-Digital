"use server";

import { refresh } from "next/cache";
import { PORTAL_ANSWER_LIMIT, PORTAL_UPLOAD_LIMIT } from "@/config/portal";
import { formObject, runAction } from "@/lib/actions";
import { requireClientSession } from "@/lib/portal-auth";
import { takeToken } from "@/lib/rate-limit";
import { parseId } from "@/lib/validations/actions";
import { deliverableRequestSchema, deliverableResponseSchema, shareUploadSchema } from "@/lib/validations/portal";
import { addDeliverableRequest, createChangeFileUpload, respondToDeliverable } from "@/services/portal";
import type { ActionResult, ActionState } from "@/types/actions";
import type { SignedUpload } from "@/types/services";

/** Where the browser uploads a file attached to a request for changes: a one-time URL in the client's own folder. */
export async function requestChangeUploadAction(input: unknown): Promise<ActionResult<SignedUpload>> {
  return runAction(async () => {
    const actor = await requireClientSession();
    const { filename } = shareUploadSchema.parse(input);
    if (!takeToken(`portal-upload:${actor.userId}`, PORTAL_UPLOAD_LIMIT, 10 * 60_000)) return { ok: false, message: "That was quick. Please wait a minute and try again." };
    return { ok: true, data: await createChangeFileUpload(actor, filename) };
  });
}

/** Approve a deliverable, or ask for changes with a note and a file. The client comes from the session, the id is re-checked. */
export async function respondToDeliverableAction(id: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireClientSession();
    const input = deliverableResponseSchema.parse(formObject(formData));
    await respondToDeliverable(actor, parseId(id), input);
    refresh();
    return { ok: true, message: input.decision === "approve" ? "Approved! Your team has been notified." : "Thanks! Your notes are with the team, and we'll be in touch." };
  });
}

/** More changes on work in hand, or on approved work (which goes back into the works), with a note and maybe a file. */
export async function requestMoreChangesAction(id: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireClientSession();
    if (!takeToken(`portal-more-changes:${actor.userId}`, PORTAL_ANSWER_LIMIT, 10 * 60_000)) return { ok: false, message: "That was quick. Please wait a minute and try again." };
    const reopened = await addDeliverableRequest(actor, parseId(id), deliverableRequestSchema.parse(formObject(formData)));
    refresh();
    return {
      ok: true,
      message: reopened ? "Sent! It's back in the works, and the team has your notes." : "Added! The team has your extra notes and will include them.",
    };
  });
}
