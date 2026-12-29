import { z } from "zod";
import { ATTACHMENT_MAX_BYTES, ATTACHMENT_MIME_TYPES, CV_MAX_BYTES, CV_MIME_TYPES, MAX_ATTACHMENTS } from "@/config/options";
import { MAX_ANSWER_LENGTH, MAX_SCREENING_QUESTIONS } from "@/config/screening";
import { APPLICATION_STATUSES, ENQUIRY_STATUSES } from "@/types/models/inbox";
import { isPageOn } from "@/lib/candidate-links";
import { idSchema, optionalText, requiredText } from "@/lib/validations/common";

/** The enquiry form asking where to upload one of its attachments. */
export const attachmentUploadSchema = z.object({
  filename: z.string().trim().min(1).max(200),
  mimeType: z.enum(ATTACHMENT_MIME_TYPES, "Attach PDFs, Office files, images, text or a zip."),
  sizeBytes: z.number().int().positive().max(ATTACHMENT_MAX_BYTES, "Each file must be 10 MB or smaller."),
});

/** An uploaded attachment: enquiries/<uuid>/<file name>, as its upload ticket issued it. */
const attachmentSchema = z.object({
  path: z.string().regex(/^enquiries\/[0-9a-f-]{36}\/[\w.-]{1,120}$/, "Attach your files again."),
  filename: z.string().trim().min(1).max(200),
});

/** The public contact form. `confirm_email` is a honeypot: people never see it, bots fill it in. */
export const enquirySchema = z.object({
  name: requiredText("Name", 120),
  email: z.email("Enter a valid email address").trim().max(254),
  company: optionalText(160),
  website: optionalText(300),
  needs: z.array(z.string().trim().min(1).max(80)).max(12).default([]),
  timing: optionalText(80),
  message: z.string().trim().max(5000, "Message is too long (max 5000)").default(""),
  attachments: z.array(attachmentSchema).max(MAX_ATTACHMENTS, `Attach up to ${MAX_ATTACHMENTS} files.`).default([]),
  confirm_email: z.string().max(0).optional(),
});

/** The home page's quote request: the enquiry form plus a rough budget. */
export const quoteRequestSchema = enquirySchema.extend({
  budget: optionalText(60),
});

export const applicationStatusSchema = z.enum(APPLICATION_STATUSES);

/** A 1–5 star rating; null clears it. */
export const applicationRatingSchema = z.number().int().min(1).max(5).nullable();

export const applicationNoteSchema = z.object({
  body: z.string().trim().min(1, "Write a note first.").max(4000, "Keep notes under 4,000 characters."),
});

/** The Careers form asking where to upload a CV. */
export const cvUploadSchema = z.object({
  filename: z.string().trim().min(1).max(200),
  mimeType: z.enum(CV_MIME_TYPES, "Upload a PDF or Word document."),
  sizeBytes: z.number().int().positive().max(CV_MAX_BYTES, "Your CV must be 5 MB or smaller."),
});

/** Where an uploaded CV lives: cv/<uuid>/<file name>, as the upload ticket issued it. */
export const cvPathSchema = z.string().regex(/^cv\/[0-9a-f-]{36}\/[\w.-]{1,120}$/, "Upload your CV again.");

const linkedinSchema = optionalText(300).refine((link) => !link || isPageOn("linkedin", link), "Enter the full LinkedIn address, such as linkedin.com/in/name.");
const githubSchema = optionalText(300).refine((link) => !link || isPageOn("github", link), "Enter the full GitHub address, such as github.com/name.");

/** HR putting an applicant's location and links right. */
export const candidateLinksSchema = z.object({ location: optionalText(120), linkedin: linkedinSchema, github: githubSchema });

/** The public job application. `confirm_email` is a honeypot, as on the contact form. */
export const applicationSchema = z.object({
  jobId: z.preprocess((value) => (value === "" ? null : value), idSchema.nullable()),
  name: requiredText("Your name", 120),
  email: z.email("Enter a valid email address").max(200),
  phone: optionalText(40),
  portfolioUrl: optionalText(300),
  location: optionalText(120),
  linkedinUrl: linkedinSchema,
  githubUrl: githubSchema,
  coverLetter: optionalText(5000),
  cvPath: cvPathSchema,
  cvFilename: z.string().trim().min(1).max(200),
  answers: z
    .array(z.object({ question: z.string().max(200), answer: z.string().trim().max(MAX_ANSWER_LENGTH, `Keep each answer under ${MAX_ANSWER_LENGTH} characters.`) }))
    .max(MAX_SCREENING_QUESTIONS)
    .default([]),
  /** The form told them AI may be used for this role. */
  screeningNotice: z.boolean().default(false),
  confirm_email: z.string().max(0).optional(),
});

export const enquiryStatusSchema = z.enum(ENQUIRY_STATUSES);

/** The enquiry list's filters from the address bar; anything malformed is dropped rather than refused. */
export const enquiryFiltersSchema = z.object({
  status: enquiryStatusSchema.optional().catch(undefined),
  assignee: z.enum(["me", "none"]).optional().catch(undefined),
  search: z
    .string()
    .trim()
    .max(100)
    .optional()
    .catch(undefined)
    .transform((value) => value || undefined),
});
