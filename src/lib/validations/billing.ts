import { z } from "zod";
import { MAX_LINE_ITEMS } from "@/config/billing";
import { idSchema, json, optionalPounds, optionalText, requiredText } from "@/lib/validations/common";
import { INVOICE_STATES, PAYMENT_METHODS, PROPOSAL_STATES } from "@/types/models/billing";

const lineItemSchema = z.object({
  description: z.string().trim().min(1, "Describe the work").max(300, "Keep it under 300 characters"),
  quantity: z.number("Enter a quantity").positive("Must be more than 0").max(100_000, "That’s too many"),
  unitPrice: z.number("Enter a price").min(0, "Can’t be negative").max(10_000_000, "That’s too much"),
});

/** The builder's lines, posted as JSON by its hidden input. */
const itemsField = json(
  z
    .array(lineItemSchema, "Add at least one line")
    .min(1, "Add at least one line")
    .max(MAX_LINE_ITEMS, `Up to ${MAX_LINE_ITEMS} lines`),
);

const requiredDate = (label: string) =>
  z.string({ error: `${label} is required` }).regex(/^\d{4}-\d{2}-\d{2}$/, `${label} is required`);

const taxRate = z.preprocess(
  (value) => (value === "" || value === undefined ? 0 : Number(value)),
  z.number("Enter a percentage").min(0, "Can’t be negative").max(100, "Up to 100%"),
);

const pricing = {
  items: itemsField,
  discount: optionalPounds().transform((value) => value ?? 0),
  taxRate,
  notes: optionalText(2000),
};

/** "lead:<id>" or "client:<id>", from the customer picker. */
const customerSchema = z
  .string({ error: "Choose who it’s for" })
  .regex(/^(lead|client):[0-9a-f-]{36}$/i, "Choose who it’s for")
  .transform((value) => {
    const [kind, id] = value.split(":");
    return kind === "lead" ? { leadId: id, clientId: null } : { leadId: null, clientId: id };
  });

/** The project a proposal or invoice is for: "" → null. The service checks it belongs to the client. */
const projectField = z.preprocess((value) => (value === "" || value === undefined ? null : value), idSchema.nullable());

export const proposalSchema = z.object({
  title: requiredText("Title", 160),
  customer: customerSchema,
  projectId: projectField,
  validUntil: requiredDate("Valid until"),
  terms: optionalText(4000),
  ...pricing,
});

export const invoiceSchema = z
  .object({
    clientId: z.uuid("Choose a client"),
    proposalId: z.preprocess((value) => (value === "" || value === undefined ? null : value), idSchema.nullable()),
    projectId: projectField,
    issueDate: requiredDate("Issue date"),
    dueDate: requiredDate("Due date"),
    ...pricing,
  })
  .refine((value) => value.dueDate >= value.issueDate, { message: "Due date can’t be before the issue date", path: ["dueDate"] });

export const paymentSchema = z.object({
  amount: optionalPounds()
    .refine((value) => value !== null && value > 0, "Enter the amount received")
    .transform((value) => value ?? 0),
  method: z.enum(PAYMENT_METHODS, "Choose how it was paid"),
  paidOn: requiredDate("Date"),
  reference: optionalText(200),
});

/** A customer's answer on the proposal page. */
export const proposalResponseSchema = z.object({
  decision: z.enum(["accept", "reject"]),
  note: optionalText(1000),
});

/** Public links carry a 32-character random token. */
export const publicTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{32}$/);

const filterText = z
  .string()
  .trim()
  .max(100)
  .optional()
  .catch(undefined)
  .transform((value) => value || undefined);

export const proposalFiltersSchema = z.object({
  search: filterText,
  status: z.enum(PROPOSAL_STATES).optional().catch(undefined),
});

export const invoiceFiltersSchema = z.object({
  search: filterText,
  status: z.enum(INVOICE_STATES).optional().catch(undefined),
});
