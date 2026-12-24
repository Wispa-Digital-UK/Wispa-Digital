import { z } from "zod";
import { caseSectionsSchema } from "@/lib/case-sections";
import { caseVisuals, employmentTypes, OTHER_AUTHOR, serviceIcons, technologyCategories, values, workModes } from "@/config/options";
import {
  checkbox,
  idSchema,
  imageField,
  imageRefSchema,
  json,
  lineList,
  optionalDate,
  optionalDateTime,
  optionalText,
  optionalUrl,
  requiredText,
  richTextField,
  seoFields,
  slugSchema,
  tagsField,
  videoField,
} from "@/lib/validations/common";

export const serviceSchema = z.object({
  title: requiredText("Title", 120),
  slug: slugSchema,
  icon: z.enum(values(serviceIcons)),
  shortDescription: requiredText("Short description", 300),
  headline: requiredText("Headline", 160),
  intro: requiredText("Intro", 400),
  items: json(
    z
      .array(z.object({ title: requiredText("Item title", 120), text: requiredText("Item description", 300) }))
      .max(12, "At most 12 items")
      .default([]),
  ),
  related: tagsField(6),
  isSpeciality: checkbox(),
  cover: imageField(),
  isPublished: checkbox(),
  ...seoFields,
});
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
  engagement: optionalText(60),
  art: z
    .string()
    .optional()
    .transform((v) => (v ? v : null))
    .pipe(z.enum(values(caseVisuals)).nullable()),
  scope: tagsField(8),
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
    .pipe(z.number("Enter a year, e.g. 2026").int().min(1990).max(2100).nullable()),
  projectUrl: optionalUrl(),
  isFeatured: checkbox(),
  isPublished: checkbox(),
  heroVideo: videoField(),
  heroFigure: optionalText(60),
  heroCaption: optionalText(300),
  ctaLabel: optionalText(40),
  facts: json(
    z
      .array(z.object({ label: requiredText("Label", 30), value: requiredText("Value", 120) }))
      .max(6, "At most 6 facts")
      .default([]),
  ),
  sections: json(caseSectionsSchema),
  ...seoFields,
});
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
    .pipe(z.union([idSchema, z.literal(OTHER_AUTHOR)]).nullable()),
  /** Typed when the author is "Other". */
  authorName: optionalText(80),
  tags: tagsField(10),
  status: z.enum(["draft", "published"]),
  publishedAt: optionalDateTime(),
  ...seoFields,
}).superRefine((post, ctx) => {
  if (post.authorId === OTHER_AUTHOR && !post.authorName) {
    ctx.addIssue({ code: "custom", path: ["authorName"], message: "Author name is required" });
  }
});
export const teamMemberSchema = z.object({
  name: requiredText("Name", 80),
  role: requiredText("Role", 80),
  photo: imageField(),
  bio: optionalText(1000),
  linkedinUrl: optionalUrl(),
  isPublished: checkbox(),
});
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
export const technologySchema = z.object({
  name: requiredText("Name", 60),
  category: z.enum(values(technologyCategories)),
  logo: imageField(),
  description: optionalText(200),
  isPublished: checkbox(),
});
export const jobOpeningSchema = z.object({
  title: requiredText("Title", 120),
  // /careers/apply is the general application page, so no job can live there.
  slug: slugSchema.refine((slug) => slug !== "apply", "“apply” is taken by the application page."),
  department: requiredText("Department", 60),
  location: requiredText("Location", 80),
  employmentType: z.enum(values(employmentTypes)),
  workMode: z.enum(values(workModes)),
  salaryRange: optionalText(80),
  summary: requiredText("Summary", 300),
  responsibilities: lineList("Responsibilities", 20, 200),
  requirements: lineList("Requirements", 20, 200),
  niceToHave: lineList("Nice to have", 20, 200),
  benefits: lineList("Benefits", 20, 200),
  body: richTextField(),
  closesAt: optionalDate(),
  isOpen: checkbox(),
});
