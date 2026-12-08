import { z } from "zod";
import { employmentTypes, serviceIcons, technologyCategories, values, workModes } from "@/config/options";
import {
  checkbox,
  idSchema,
  imageField,
  imageRefSchema,
  json,
  optionalDate,
  optionalDateTime,
  optionalText,
  optionalUrl,
  requiredText,
  richTextField,
  seoFields,
  slugSchema,
  tagsField,
} from "@/lib/validations/common";

export const serviceSchema = z.object({
  title: requiredText("Title", 120),
  slug: slugSchema,
  icon: z.enum(values(serviceIcons)),
  shortDescription: requiredText("Short description", 300),
  body: richTextField(),
  deliverables: tagsField(12),
  cover: imageField(),
  isPublished: checkbox(),
  ...seoFields,
});
export type ServiceInput = z.infer<typeof serviceSchema>;

export const metricsField = () =>
  json(
    z
      .array(z.object({ value: requiredText("Value", 20), label: requiredText("Label", 60) }))
      .max(6, "At most 6 metrics")
      .default([]),
  );

export const caseStudySchema = z.object({
  title: requiredText("Title", 160),
  slug: slugSchema,
  clientName: requiredText("Client name", 120),
  summary: requiredText("Summary", 400),
  cover: imageField(),
  challenge: richTextField(),
  solution: richTextField(),
  results: richTextField(),
  metrics: metricsField(),
  gallery: json(z.array(imageRefSchema).max(24, "At most 24 images").default([])),
  tags: tagsField(),
  year: z
    .string()
    .optional()
    .transform((v) => (v ? Number(v) : null))
    .pipe(z.number().int().min(1990).max(2100).nullable()),
  projectUrl: optionalUrl(),
  isFeatured: checkbox(),
  isPublished: checkbox(),
  ...seoFields,
});
export type CaseStudyInput = z.infer<typeof caseStudySchema>;

export const blogPostSchema = z.object({
  title: requiredText("Title", 160),
  slug: slugSchema,
  excerpt: requiredText("Excerpt", 300),
  cover: imageField(),
  body: richTextField(),
  authorId: z
    .string()
    .optional()
    .transform((v) => (v ? v : null))
    .pipe(idSchema.nullable()),
  tags: tagsField(10),
  status: z.enum(["draft", "published"]),
  publishedAt: optionalDateTime(),
  ...seoFields,
});
export type BlogPostInput = z.infer<typeof blogPostSchema>;

export const teamMemberSchema = z.object({
  name: requiredText("Name", 80),
  role: requiredText("Role", 80),
  photo: imageField(),
  bio: optionalText(1000),
  linkedinUrl: optionalUrl(),
  isPublished: checkbox(),
});
export type TeamMemberInput = z.infer<typeof teamMemberSchema>;

export const testimonialSchema = z.object({
  quote: requiredText("Quote", 600),
  authorName: requiredText("Author name", 80),
  authorRole: optionalText(80),
  company: optionalText(80),
  avatar: imageField(),
  caseStudyId: z
    .string()
    .optional()
    .transform((v) => (v ? v : null))
    .pipe(idSchema.nullable()),
  isPublished: checkbox(),
});
export type TestimonialInput = z.infer<typeof testimonialSchema>;

export const technologySchema = z.object({
  name: requiredText("Name", 60),
  category: z.enum(values(technologyCategories)),
  logo: imageField(),
  description: optionalText(200),
  isPublished: checkbox(),
});
export type TechnologyInput = z.infer<typeof technologySchema>;

export const jobOpeningSchema = z.object({
  title: requiredText("Title", 120),
  slug: slugSchema,
  department: requiredText("Department", 60),
  location: requiredText("Location", 80),
  employmentType: z.enum(values(employmentTypes)),
  workMode: z.enum(values(workModes)),
  salaryRange: optionalText(80),
  summary: requiredText("Summary", 300),
  body: richTextField(),
  closesAt: optionalDate(),
  isOpen: checkbox(),
});
export type JobOpeningInput = z.infer<typeof jobOpeningSchema>;
