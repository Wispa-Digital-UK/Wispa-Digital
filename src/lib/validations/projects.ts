import { z } from "zod";
import { activePortalPermissions, formerProjectTabs } from "@/config/projects";
import { checkbox, idSchema, json, optionalDate, optionalDateTime, optionalPounds, optionalText, optionalUrl, requiredText } from "@/lib/validations/common";
import { DELIVERABLE_STATUSES, DOCUMENT_CATEGORIES, PROJECT_STATUSES } from "@/types/models/portal";
import { MEETING_STATUSES, PORTAL_PERMISSIONS, PROJECT_ATTENTION, PROJECT_TABS, TASK_PRIORITIES, TASK_STATUSES } from "@/types/models/projects";

/** An optional id from a select: "" → null. */
const optionalId = () => z.preprocess((value) => (value === "" || value === undefined ? null : value), idSchema.nullable());

/** A file uploaded straight to a project's folder in the private bucket; the server checks the folder and the file. */
export const projectFileSchema = z.object({
  path: z.string().regex(/^portal\/[0-9a-f-]{36}\/(deliverables|documents)\/[0-9a-f-]{36}\/[\w.-]{1,120}$/, "Upload the file again."),
  filename: z.string().trim().min(1).max(200),
});

export const projectSchema = z
  .object({
    clientId: z.uuid("Choose a client"),
    name: requiredText("Name", 160),
    summary: optionalText(2000),
    status: z.enum(PROJECT_STATUSES, "Choose a status"),
    progress: z.preprocess(
      (value) => (value === "" || value === undefined ? 0 : Number(value)),
      z.number("Enter a number").int("Whole numbers only").min(0, "From 0").max(100, "Up to 100"),
    ),
    startDate: optionalDate(),
    dueDate: optionalDate(),
    budget: optionalPounds(),
    internalNotes: optionalText(4000),
    clientVisible: checkbox(),
  })
  .refine((value) => !value.startDate || !value.dueDate || value.dueDate >= value.startDate, {
    message: "Due date can’t be before the start",
    path: ["dueDate"],
  });

const checklistField = json(
  z
    .array(z.object({ text: z.string().trim().min(1).max(200, "Keep each item under 200 characters"), done: z.boolean() }))
    .max(30, "Up to 30 checklist items")
    .default([]),
);

/** "design, copy" → ["design", "copy"]: lower case, no repeats, up to 8. */
const labelsField = z.preprocess(
  (value) =>
    typeof value === "string"
      ? [...new Set(value.split(",").map((label) => label.trim().toLowerCase()).filter(Boolean))]
      : (value ?? []),
  z.array(z.string().max(30, "Keep labels under 30 characters")).max(8, "Up to 8 labels"),
);

export const taskSchema = z.object({
  title: requiredText("Title", 200),
  description: optionalText(4000),
  status: z.enum(TASK_STATUSES, "Choose a status"),
  priority: z.enum(TASK_PRIORITIES, "Choose a priority"),
  assigneeId: optionalId(),
  milestoneId: optionalId(),
  dueDate: optionalDate(),
  labels: labelsField,
  checklist: checklistField,
});

/** The board's quick add: a title, into a column. */
export const quickTaskSchema = z.object({
  title: requiredText("Title", 200),
  status: z.enum(TASK_STATUSES).catch("todo"),
});

export const taskStatusSchema = z.enum(TASK_STATUSES);

export const milestoneSchema = z.object({
  title: requiredText("Title", 160),
  description: optionalText(1000),
  dueDate: optionalDate(),
  clientVisible: checkbox(),
});

export const meetingSchema = z
  .object({
    title: requiredText("Title", 160),
    startsAt: optionalDateTime().refine((value) => value !== null, "Pick when it starts"),
    minutes: z.preprocess((value) => Number(value || 30), z.number().int().min(5, "At least 5 minutes").max(480, "Up to 8 hours")),
    meetingUrl: optionalUrl(),
    notes: optionalText(2000),
    clientNotes: optionalText(2000),
    status: z.enum(MEETING_STATUSES).catch("scheduled"),
    // "cal": book a free slot on Cal.com (it makes the link and invites the client); anything else is added by hand.
    via: z.enum(["cal", "hand"]).catch("hand"),
  })
  .transform(({ minutes, startsAt, ...rest }) => {
    const starts = startsAt as Date;
    return { ...rest, startsAt: starts, endsAt: new Date(starts.getTime() + minutes * 60_000) };
  });

export const deliverableSchema = z.object({
  title: requiredText("Title", 160),
  description: optionalText(2000),
  status: z.enum(DELIVERABLE_STATUSES, "Choose a status"),
  dueDate: optionalDate(),
  internalNotes: optionalText(2000),
  clientVisible: checkbox(),
  file: json(projectFileSchema.nullable().optional().transform((value) => value ?? null)),
});

export const documentSchema = z.object({
  title: requiredText("Title", 160),
  category: z.enum(DOCUMENT_CATEGORIES, "Choose a category"),
  clientVisible: checkbox(),
  file: json(projectFileSchema.nullable().optional()).refine((value) => Boolean(value), "Choose a file to upload"),
});

export const projectContactSchema = z.object({
  contactId: z.uuid("Choose a person"),
  isMain: checkbox(),
});

/** Portal permissions from a form or the toggles; retired ones are dropped. */
export const portalPermissionsSchema = z
  .array(z.enum(PORTAL_PERMISSIONS))
  .max(PORTAL_PERMISSIONS.length)
  .transform((list) => [...new Set(list)].filter((permission) => activePortalPermissions.includes(permission)));

/** Filing an older conversation under a project. */
export const assignThreadSchema = z.object({ projectId: z.uuid("Choose a project") });

/** The team starting a conversation with the client from a project. */
export const staffThreadSchema = z.object({
  subject: requiredText("Subject", 160),
  body: requiredText("Message", 5000),
});

export const projectUploadSchema = z.object({
  kind: z.enum(["deliverables", "documents"]),
  filename: z.string().trim().min(1).max(200),
});

/** The projects list's filters, from the URL. Bad values are dropped, not errors. */
export const projectFiltersSchema = z.object({
  status: z.enum(PROJECT_STATUSES).optional().catch(undefined),
  client: idSchema.optional().catch(undefined),
  q: z.string().trim().max(100).optional().catch(undefined),
  attention: z.enum(PROJECT_ATTENTION).optional().catch(undefined),
});

/** Task filters, from the URL: "me" or a person, a priority, only overdue ones, one project. */
export const taskFiltersSchema = z.object({
  assignee: z.union([z.literal("me"), idSchema]).optional().catch(undefined),
  priority: z.enum(TASK_PRIORITIES).optional().catch(undefined),
  overdue: z.literal("1").optional().catch(undefined),
  project: idSchema.optional().catch(undefined),
});

export const projectTabSchema = z.preprocess((value) => (typeof value === "string" ? (formerProjectTabs[value] ?? value) : value), z.enum(PROJECT_TABS)).catch("overview");
