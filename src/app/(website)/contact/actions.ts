"use server";

import { headers } from "next/headers";
import { runAction } from "@/lib/actions";
import { clientIp, hashIp, takeToken } from "@/lib/rate-limit";
import { enquirySchema } from "@/lib/validations/inbox";
import { createEnquiry } from "@/services/enquiries";
import type { ActionResult } from "@/types/actions";

/** The contact form's submit: saves the enquiry to the admin inbox. */
export async function sendEnquiryAction(input: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const { confirm_email, needs, ...fields } = enquirySchema.parse(input);
    // A filled honeypot is a bot: answer as if it worked so it doesn't try again.
    if (confirm_email) return { ok: true };

    const ipHash = hashIp(await clientIp());
    if (!takeToken(`enquiry:${ipHash}`, 3, 60_000)) {
      return { ok: false, message: "That was quick. Please wait a minute and try again." };
    }
    await createEnquiry({ ...fields, needs }, { ipHash, userAgent: (await headers()).get("user-agent") });
    return { ok: true };
  });
}
