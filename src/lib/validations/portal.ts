import { z } from "zod";
import { MAX_ATTACHMENTS } from "@/config/options";
import { PROJECT_FILE_MIME_TYPES, PROJECT_FILE_RULES } from "@/config/projects";
import { checkbox, idSchema, json, optionalText, requiredText } from "@/lib/validations/common";
import { TEAM_RELATIONSHIPS } from "@/types/models/team-requests";

const email = z.email("Enter a valid email address").max(200).transform((v) => v.toLowerCase());

/** The portal's forgot-password form. */
export const portalForgotPasswordSchema = z.object({ email });

/** Staff giving one of a client's people portal access. */
export const portalInviteSchema = z.object({ name: requiredText("Name", 80), email });

/** A client asking for someone to be added to their portal. The permissions they tick come separately. */
export const teamRequestSchema = z.object({
  name: requiredText("Name", 80),
  email,
  jobTitle: optionalText(80),
  relationship: z.enum(TEAM_RELATIONSHIPS, "Choose how they work with you"),
});

/** Turning a team member request down: the client is told why. */
export const teamRequestRejectSchema = z.object({ reason: requiredText("Reason", 500) });

/** Suspending a portal login or letting it sign in again. */
export const portalUserStatusSchema = z.object({ userId: idSchema, status: z.enum(["active", "suspended"]) });

/** A file a client attached when asking for changes: portal/<client id>/changes/<uuid>/<file name>, as its upload ticket issued it. */
const changeFileSchema = z.object({
  path: z.string().regex(/^portal\/[0-9a-f-]{36}\/changes\/[0-9a-f-]{36}\/[\w.-]{1,120}$/, "Upload the file again."),
  filename: z.string().trim().min(1).max(200),
});

/** A client answering a deliverable: approve it, or ask for changes, say what and, if they like, attach a file. */
export const deliverableResponseSchema = z
  .object({
    decision: z.enum(["approve", "changes"]),
    note: optionalText(1000),
    file: json(changeFileSchema.nullable().optional().transform((value) => value ?? null)),
  })
  .refine((value) => value.decision === "approve" || value.note, { message: "Tell us what you'd like changed", path: ["note"] });

/** More changes on a deliverable after the client's first answer: what else, and if they like, a file. */
export const deliverableRequestSchema = z.object({
  note: requiredText("What you'd like changed", 1000),
  file: json(changeFileSchema.nullable().optional().transform((value) => value ?? null)),
});

/** A file a client uploaded for a message: portal/<client id>/messages/<uuid>/<file name>, as its upload ticket issued it. */
const portalAttachmentSchema = z.object({
  path: z.string().regex(/^portal\/[0-9a-f-]{36}\/messages\/[0-9a-f-]{36}\/[\w.-]{1,120}$/, "Attach your files again."),
  filename: z.string().trim().min(1).max(200),
});

/** A message in a thread. Attachments come as JSON from a hidden input once they have uploaded. */
export const portalMessageSchema = z.object({
  body: requiredText("Message", 5000),
  attachments: json(z.array(portalAttachmentSchema).max(MAX_ATTACHMENTS, `Attach up to ${MAX_ATTACHMENTS} files.`)).default([]),
});

/** Starting a conversation: a subject, the project it is about (every conversation lives in one), and the first message. */
export const portalThreadSchema = portalMessageSchema.extend({
  subject: requiredText("Subject", 160),
  projectId: z.uuid("Pick the project this is about."),
});

/** A client asking where to upload a file they want to share. Storage checks the type and size again once it lands. */
export const shareUploadSchema = z.object({
  filename: z.string().trim().min(1).max(200),
  mimeType: z.enum(PROJECT_FILE_MIME_TYPES, `Share ${PROJECT_FILE_RULES.kinds}.`),
  sizeBytes: z.number().int().positive().max(PROJECT_FILE_RULES.maxBytes, "Files can be up to 50 MB."),
});

/** A file a client shared: portal/<client id>/shared/<uuid>/<file name>, as its upload ticket issued it. */
const sharedFileSchema = z.object({
  path: z.string().regex(/^portal\/[0-9a-f-]{36}\/shared\/[0-9a-f-]{36}\/[\w.-]{1,120}$/, "Upload the file again."),
  filename: z.string().trim().min(1).max(200),
});

/** Sharing a file with the team: the project it is for, an optional title (the file's name otherwise) and the upload. */
export const portalShareSchema = z.object({
  projectId: z.uuid("Pick the project this file is for."),
  title: optionalText(160),
  file: json(sharedFileSchema.nullable().optional()).refine((value) => Boolean(value), "Choose a file to share"),
});

/** What a client may change about themselves. Their email, company and access are the team's to change. */
export const portalProfileSchema = z.object({
  name: requiredText("Name", 80),
  phone: optionalText(40),
  jobTitle: optionalText(80),
});

/** The profile's email switches: an unticked one isn't sent at all, so it reads as off. */
export const emailPreferencesSchema = z.object({ messages: checkbox(), progress: checkbox(), meetings: checkbox() });

/** Staff writing in a client conversation: a reply the client sees, or an internal note they never do. */
export const staffMessageSchema = z.object({
  body: requiredText("Message", 5000),
  internal: checkbox(),
});

/** Filters for lists of conversations in the admin; "unassigned" is the older ones that have no project. */
export const staffThreadFiltersSchema = z.object({
  show: z.enum(["unread", "unassigned"]).optional().catch(undefined),
  client: idSchema.optional().catch(undefined),
  project: idSchema.optional().catch(undefined),
});
