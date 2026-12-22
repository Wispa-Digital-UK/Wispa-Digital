"use server";

import { refresh } from "next/cache";
import { formObject, runAction } from "@/lib/actions";
import { requireClientSession } from "@/lib/portal-auth";
import { parseId } from "@/lib/validations/actions";
import { deliverableResponseSchema } from "@/lib/validations/portal";
import { respondToDeliverable } from "@/services/portal";
import type { ActionResult, ActionState } from "@/types/actions";

/** Approve a deliverable, or ask for changes with a note. The client comes from the session, the id is re-checked. */
export async function respondToDeliverableAction(id: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireClientSession();
    const { decision, note } = deliverableResponseSchema.parse(formObject(formData));
    await respondToDeliverable(actor, parseId(id), decision, note);
    refresh();
    return { ok: true, message: decision === "approve" ? "Approved. Thank you!" : "Thanks. We've passed your notes to the team." };
  });
}
