"use server";

import { runAction } from "@/lib/actions";
import { requireAdmin } from "@/lib/session";
import { parseId } from "@/lib/validations/actions";
import { retryEmail } from "@/services/emails";
import type { ActionResult } from "@/types/actions";

/** Sends a failed email again, exactly as it was. */
export async function retryEmailAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const sent = await retryEmail(actor, parseId(id));
    return sent ? { ok: true, message: "Email sent." } : { ok: false, message: "Resend still refused it. The reason is in the log." };
  });
}
