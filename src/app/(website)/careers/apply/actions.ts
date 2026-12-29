"use server";

import { after } from "next/server";
import { runAction } from "@/lib/actions";
import { clientIp, hashIp, takeToken } from "@/lib/rate-limit";
import { screenSoon } from "@/lib/screen-soon";
import { applicationSchema, cvUploadSchema } from "@/lib/validations/inbox";
import { sendApplicationReceived } from "@/services/candidate-emails";
import { createApplication, createCvUpload } from "@/services/careers";
import { rememberCvFile } from "@/services/duplicates";
import type { ActionResult } from "@/types/actions";
import type { SignedUpload } from "@/types/services";

const TOO_FAST = "That was quick. Please wait a minute and try again.";

/** Step one of applying: a one-time URL the browser uploads the CV to, straight to private storage. */
export async function requestCvUploadAction(input: unknown): Promise<ActionResult<SignedUpload>> {
  return runAction(async () => {
    const { filename } = cvUploadSchema.parse(input);
    const ipHash = hashIp(await clientIp());
    if (!takeToken(`cv-upload:${ipHash}`, 6, 10 * 60_000)) return { ok: false, message: TOO_FAST };
    return { ok: true, data: await createCvUpload(filename) };
  });
}

/** Step two: saves the application, which shows as New on the admin's Applicants board. */
export async function submitApplicationAction(input: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const { confirm_email, ...application } = applicationSchema.parse(input);
    // A filled honeypot is a bot: answer as if it worked so it doesn't try again.
    if (confirm_email) return { ok: true };

    const ipHash = hashIp(await clientIp());
    if (!takeToken(`application:${ipHash}`, 3, 60_000)) return { ok: false, message: TOO_FAST };
    const id = await createApplication(application, { ipHash, userAgent: null });
    // After the response: the "application received" email never slows or fails the form.
    after(() => sendApplicationReceived(id));
    after(() => rememberCvFile(id));
    screenSoon();
    return { ok: true };
  });
}
