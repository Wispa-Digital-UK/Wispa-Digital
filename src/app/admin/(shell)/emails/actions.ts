"use server";

import { formObject, runAction } from "@/lib/actions";
import { requireAdmin } from "@/lib/session";
import { replyOwnerSchema, replySchema } from "@/lib/validations/email";
import { sendReply } from "@/services/emails";
import type { ActionResult, ActionState } from "@/types/actions";

/** The reply composer's send: emails the enquiry, lead or client through Resend and logs it. */
export async function sendReplyAction(owner: unknown, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const to = await sendReply(actor, replyOwnerSchema.parse(owner), replySchema.parse(formObject(formData)));
    return { ok: true, message: `Email sent to ${to}.` };
  });
}
