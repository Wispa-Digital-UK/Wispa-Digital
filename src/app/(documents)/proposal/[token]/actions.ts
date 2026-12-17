"use server";

import { formObject, runAction } from "@/lib/actions";
import { clientIp, hashIp, takeToken } from "@/lib/rate-limit";
import { proposalResponseSchema, publicTokenSchema } from "@/lib/validations/billing";
import { recordProposalView, respondToProposal } from "@/services/proposals";
import type { ActionResult, ActionState } from "@/types/actions";

/** Called once the page has opened in a browser, so link previews and mail scanners don't count as a view. */
export async function recordProposalViewAction(token: string): Promise<void> {
  const parsed = publicTokenSchema.safeParse(token);
  if (!parsed.success) return;
  if (!takeToken(`proposal-view:${hashIp(await clientIp())}`, 30, 60_000)) return;
  await recordProposalView(parsed.data);
}

export async function respondToProposalAction(token: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  if (!takeToken(`proposal-answer:${hashIp(await clientIp())}`, 5, 60_000)) {
    return { ok: false, message: "That was quick. Please wait a minute and try again." };
  }
  return runAction(async () => {
    const { decision, note } = proposalResponseSchema.parse(formObject(formData));
    await respondToProposal(publicTokenSchema.parse(token), decision, note);
    return {
      ok: true,
      message: decision === "accept" ? "Thank you! We’ve let the team know, and they’ll be in touch about next steps." : "Thanks for letting us know.",
    };
  });
}
