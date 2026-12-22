"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { PORTAL_MESSAGE_LIMIT, PORTAL_UPLOAD_LIMIT } from "@/config/portal";
import { formObject, runAction } from "@/lib/actions";
import { requireClientSession } from "@/lib/portal-auth";
import { takeToken } from "@/lib/rate-limit";
import { parseId } from "@/lib/validations/actions";
import { idSchema } from "@/lib/validations/common";
import { attachmentUploadSchema } from "@/lib/validations/inbox";
import { portalMessageSchema, portalThreadSchema } from "@/lib/validations/portal";
import { createPortalMessageUpload, markPortalThreadRead, sendPortalMessage, startPortalThread } from "@/services/portal-messages";
import type { ActionResult, ActionState } from "@/types/actions";
import type { SignedUpload } from "@/types/services";

const TOO_FAST = "That was quick. Please wait a minute and try again.";

/** Where the browser uploads one attachment: a one-time URL in the client's own folder. Type and size are checked first. */
export async function requestPortalUploadAction(input: unknown): Promise<ActionResult<SignedUpload>> {
  return runAction(async () => {
    const actor = await requireClientSession();
    const { filename } = attachmentUploadSchema.parse(input);
    if (!takeToken(`portal-upload:${actor.userId}`, PORTAL_UPLOAD_LIMIT, 10 * 60_000)) return { ok: false, message: TOO_FAST };
    return { ok: true, data: await createPortalMessageUpload(actor, filename) };
  });
}

/** Starts a conversation and opens it. */
export async function startThreadAction(_prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireClientSession();
    if (!takeToken(`portal-message:${actor.userId}`, PORTAL_MESSAGE_LIMIT, 60_000)) return { ok: false, message: TOO_FAST };
    const id = await startPortalThread(actor, portalThreadSchema.parse(formObject(formData)));
    redirect(`/portal/messages/${id}`);
  });
}

export async function sendMessageAction(threadId: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireClientSession();
    if (!takeToken(`portal-message:${actor.userId}`, PORTAL_MESSAGE_LIMIT, 60_000)) return { ok: false, message: TOO_FAST };
    await sendPortalMessage(actor, parseId(threadId), portalMessageSchema.parse(formObject(formData)));
    refresh();
    return { ok: true, message: "Message sent." };
  });
}

/** Called once a conversation has opened in the browser, so link prefetches don't count as reading it. */
export async function markThreadReadAction(threadId: string): Promise<void> {
  const actor = await requireClientSession();
  // Fired from the browser: a bad id just does nothing.
  const parsed = idSchema.safeParse(threadId);
  if (parsed.success) await markPortalThreadRead(actor, parsed.data);
}
