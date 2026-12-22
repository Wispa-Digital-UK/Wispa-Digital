import { z } from "zod";
import { idSchema, requiredText } from "@/lib/validations/common";

/** The reply composer: a subject and the message. */
export const replySchema = z.object({
  subject: requiredText("Subject", 200),
  message: z.string().trim().min(1, "Write a message first.").max(10_000, "Keep it under 10,000 characters."),
});

/** Which record a reply is about. Proposals and invoices go out with their own Send. */
export const replyOwnerSchema = z.object({
  kind: z.enum(["enquiry", "lead", "client", "project"]),
  id: idSchema,
  /** For a project: which of the client's people it goes to (the main contact when left out). */
  contactId: idSchema.optional(),
});
