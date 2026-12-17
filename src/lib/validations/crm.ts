import { z } from "zod";
import { checkbox, idSchema, optionalDateTime, optionalPounds, optionalText, optionalUrl, requiredText } from "@/lib/validations/common";
import { CLIENT_STATUSES, LEAD_PRIORITIES, LEAD_SOURCES, LEAD_STAGES } from "@/types/models/crm";

export const leadStageSchema = z.enum(LEAD_STAGES);

export const leadPrioritySchema = z.enum(LEAD_PRIORITIES);

/** An admin a record is assigned to; empty means nobody. */
export const assigneeSchema = z.preprocess((value) => (value === "" ? null : value), idSchema.nullable());

export const leadSchema = z
  .object({
    name: requiredText("Name", 160),
    email: z
      .string()
      .trim()
      .max(200)
      .optional()
      .refine((value) => !value || z.email().safeParse(value).success, "Enter a valid email address")
      .transform((value) => (value ? value.toLowerCase() : null)),
    phone: optionalText(40),
    company: optionalText(160),
    budget: optionalPounds(),
    source: z.enum(LEAD_SOURCES, "Choose where the lead came from"),
    stage: leadStageSchema,
    priority: leadPrioritySchema,
    assignedTo: assigneeSchema,
    nextFollowUp: optionalDateTime(),
    details: optionalText(5000),
  })
  .refine((value) => value.email || value.phone, { message: "Add an email or a phone number", path: ["email"] });

export const followUpSchema = optionalDateTime();

export const noteSchema = z.object({
  body: z.string().trim().min(1, "Write a note first.").max(4000, "Keep notes under 4,000 characters."),
});

const filterText = z
  .string()
  .trim()
  .max(100)
  .optional()
  .catch(undefined)
  .transform((value) => value || undefined);

const filterDate = z.iso.date().optional().catch(undefined);

/** The pipeline's filters from the address bar; anything malformed is dropped rather than refused. */
export const leadFiltersSchema = z.object({
  search: filterText,
  assignee: z.union([z.enum(["me", "none"]), idSchema]).optional().catch(undefined),
  source: z.enum(LEAD_SOURCES).optional().catch(undefined),
  priority: leadPrioritySchema.optional().catch(undefined),
  stage: leadStageSchema.optional().catch(undefined),
  from: filterDate,
  to: filterDate,
});

export const clientFiltersSchema = z.object({
  search: filterText,
  status: z.enum(CLIENT_STATUSES).optional().catch(undefined),
});

const optionalEmail = z
  .string()
  .trim()
  .max(200)
  .optional()
  .refine((value) => !value || z.email().safeParse(value).success, "Enter a valid email address")
  .transform((value) => (value ? value.toLowerCase() : null));

export const clientSchema = z.object({
  name: requiredText("Name", 160),
  company: optionalText(160),
  email: optionalEmail,
  phone: optionalText(40),
  website: optionalUrl(),
  address: optionalText(500),
  status: z.enum(CLIENT_STATUSES, "Choose a status"),
  notes: optionalText(5000),
});

export const clientContactSchema = z
  .object({
    name: requiredText("Name", 160),
    role: optionalText(120),
    email: optionalEmail,
    phone: optionalText(40),
    isPrimary: checkbox(),
  })
  .refine((value) => value.email || value.phone, { message: "Add an email or a phone number", path: ["email"] });
