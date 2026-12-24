"use server";

import { runAction } from "@/lib/actions";
import { clientIp, hashIp, takeToken } from "@/lib/rate-limit";
import { publicTokenSchema } from "@/lib/validations/billing";
import { interviewAnswerSchema } from "@/lib/validations/hiring";
import { respondToInterview } from "@/services/interviews";
import type { ActionResult, ActionState } from "@/types/actions";

/** The candidate confirms their interview, or asks for another time, from the link in their email. */
export async function answerInterviewAction(token: string, _prev: ActionState, formData: FormData): Promise<ActionResult> {
  if (!takeToken(`interview-answer:${hashIp(await clientIp())}`, 5, 60_000)) {
    return { ok: false, message: "That was quick. Please wait a minute and try again." };
  }
  return runAction(async () => {
    const answer = interviewAnswerSchema.parse(formData.get("answer"));
    await respondToInterview(publicTokenSchema.parse(token), answer);
    return {
      ok: true,
      message: answer === "confirmed" ? "Thank you, you’re confirmed. We look forward to speaking with you." : "Thanks for letting us know. The team will be in touch to find another time.",
    };
  });
}
