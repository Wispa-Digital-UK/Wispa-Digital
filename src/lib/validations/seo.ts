import { z } from "zod";
import { schemaTypes, values } from "@/config/options";
import { isPrivatePath, normalizePath } from "@/lib/seo-paths";
import { checkbox, imageRefSchema, json, optionalText, requiredText, slugSchema } from "@/lib/validations/common";

const sitePath = (label: string) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(300)
    .refine((value) => value.startsWith("/"), `${label} must start with /`)
    .transform(normalizePath)
    .refine((value) => !isPrivatePath(value), "Admin, login and API addresses can't be redirected");

export const redirectSchema = z
  .object({
    sourcePath: sitePath("Old address"),
    destination: z
      .string({ error: "New address is required" })
      .trim()
      .min(1, "New address is required")
      .max(500)
      .refine((value) => value.startsWith("/") || /^https:\/\/\S+$/i.test(value), "Use a path like /services or a full https:// address")
      .transform((value) => (value.startsWith("/") ? normalizePath(value) : value)),
    statusCode: z.coerce.number().pipe(z.union([z.literal(307), z.literal(308)])).default(308),
    isEnabled: checkbox(),
    note: optionalText(200),
  })
  .refine((value) => value.sourcePath !== value.destination, { path: ["destination"], message: "The new address must be different" });

const text = (max: number) => z.string().trim().max(max, `Too long (max ${max})`).default("");

const lines = (max: number) => z.array(z.string().trim().max(300)).max(max).default([]);

const addressSchema = z.object({
  streetAddress: text(200),
  addressLocality: text(100),
  addressRegion: text(100),
  postalCode: text(20),
  addressCountry: text(60),
});

const organizationFields = {
  name: text(120),
  url: text(300),
  logo: imageRefSchema.nullable().default(null),
  description: text(500),
  email: z.union([z.literal(""), z.email("Enter a valid email address")]).default(""),
  telephone: text(40),
  sameAs: lines(15).refine((urls) => urls.every((url) => /^https?:\/\/\S+$/i.test(url)), "Each profile must be a full URL"),
  address: addressSchema,
};

const coordinate = text(20).refine((value) => value === "" || Number.isFinite(Number(value)), "Use a number, e.g. 51.5072");

/** The structured-data form, posted as JSON. Its type decides which fields it has. */
export const schemaDataSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("Organization"), data: z.object({ ...organizationFields, name: requiredText("Name", 120) }) }),
  z.object({
    type: z.literal("LocalBusiness"),
    data: z.object({
      ...organizationFields,
      name: requiredText("Name", 120),
      businessType: text(60).refine((value) => /^[A-Za-z]*$/.test(value), "Use a schema.org type name, e.g. ProfessionalService"),
      priceRange: text(20),
      latitude: coordinate,
      longitude: coordinate,
      openingHours: lines(14),
    }),
  }),
  z.object({
    type: z.literal("FAQPage"),
    data: z.object({
      questions: z
        .array(z.object({ question: requiredText("Question", 300), answer: requiredText("Answer", 2000) }))
        .min(1, "Add at least one question")
        .max(30),
    }),
  }),
  z.object({
    type: z.literal("Service"),
    data: z.object({
      name: requiredText("Service name", 120),
      serviceType: text(120),
      description: text(500),
      areaServed: text(120),
      url: text(300),
    }),
  }),
]);

export const seoSchemaFormSchema = z.object({
  name: requiredText("Name", 120),
  target: z.string().regex(/^(site|page:[a-z0-9-]+)$/, "Choose where it appears"),
  isEnabled: checkbox(),
  schema: json(schemaDataSchema),
});

export const schemaTypeSchema = z.enum(values(schemaTypes));

export const seoEntrySchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("page"),
    id: z.string().regex(/^[a-z0-9-]+$/),
    metaTitle: text(70),
    metaDescription: text(170),
  }),
  z.object({
    kind: z.literal("post"),
    id: z.uuid(),
    metaTitle: text(70),
    metaDescription: text(170),
    slug: slugSchema,
  }),
]);

export const notFoundPathSchema = z.string().trim().min(1).max(300).transform(normalizePath);
