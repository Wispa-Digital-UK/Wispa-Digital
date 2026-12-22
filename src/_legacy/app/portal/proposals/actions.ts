"use server";

import { refresh } from "next/cache";
import { formObject, runAction } from "@/lib/actions";
import { requireClientSession } from "@/lib/portal-auth";
import { parseId } from "@/lib/validations/actions";
import { proposalResponseSchema } from "@/lib/validations/billing";
import { respondToClientProposal } from "@/services/proposals";
import type { ActionResult, ActionState } from "@/types/actions";

/** Accept or decline one of the client's own proposals from the portal. */
export async function respondToPortalProposalAction(id: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireClientSession();
    const { decision, note } = proposalResponseSchema.parse(formObject(formData));
    await respondToClientProposal(actor, parseId(id), decision, note);
    refresh();
    return {
      ok: true,
      message: decision === "accept" ? "Thank you! We've let the team know, and they'll be in touch about next steps." : "Thanks for letting us know.",
    };
  });
}
