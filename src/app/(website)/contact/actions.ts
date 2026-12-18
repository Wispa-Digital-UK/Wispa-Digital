"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { runAction } from "@/lib/actions";
import { clientIp, hashIp, takeToken } from "@/lib/rate-limit";
import { attachmentUploadSchema, enquirySchema, quoteRequestSchema } from "@/lib/validations/inbox";
import { sendEnquiryEmails } from "@/services/emails";
import { createEnquiry, createEnquiryUpload } from "@/services/enquiries";
import type { ActionResult } from "@/types/actions";
import type { NewEnquiry, SignedUpload } from "@/types/services";

const TOO_FAST = "That was quick. Please wait a minute and try again.";

/** Before sending: a one-time URL the browser uploads an attachment to, straight to private storage. */
export async function requestAttachmentUploadAction(input: unknown): Promise<ActionResult<SignedUpload>> {
  return runAction(async () => {
    const { filename } = attachmentUploadSchema.parse(input);
    const ipHash = hashIp(await clientIp());
    if (!takeToken(`enquiry-upload:${ipHash}`, 9, 10 * 60_000)) return { ok: false, message: TOO_FAST };
    return { ok: true, data: await createEnquiryUpload(filename) };
  });
}

/** Saves an enquiry unless the sender is going too fast; once the form has its reply, a real one is confirmed to the sender and the team is emailed. */
async function receiveEnquiry(enquiry: NewEnquiry): Promise<ActionResult> {
  const ipHash = hashIp(await clientIp());
  if (!takeToken(`enquiry:${ipHash}`, 3, 60_000)) {
    return { ok: false, message: TOO_FAST };
  }
  const received = await createEnquiry(enquiry, { ipHash, userAgent: (await headers()).get("user-agent") });
  after(() => sendEnquiryEmails(received, enquiry));
  return { ok: true };
}

/** The contact form's submit: saves the enquiry to the admin inbox. */
export async function sendEnquiryAction(input: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const { confirm_email, ...fields } = enquirySchema.parse(input);
    // A filled honeypot is a bot: answer as if it worked so it doesn't try again.
    if (confirm_email) return { ok: true };
    return receiveEnquiry({ ...fields, source: "contact_form" });
  });
}

/** The home page's quote request: lands in the inbox marked as a quote, ready to become a proposal. */
export async function requestQuoteAction(input: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const { confirm_email, ...fields } = quoteRequestSchema.parse(input);
    if (confirm_email) return { ok: true };
    return receiveEnquiry({ ...fields, source: "quote" });
  });
}
