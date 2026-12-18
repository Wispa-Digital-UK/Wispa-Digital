import { z } from "zod";
import type { ImageRef, RichTextDoc, RichTextNode, VideoRef } from "@/types/content";

/** Parses a JSON string posted by a hidden input; non-strings pass through. */
function parseJson(value: unknown): unknown {
  if (typeof value !== "string") return value;
  if (value.trim() === "") return undefined;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

export const json = <T extends z.ZodType>(schema: T) => z.preprocess(parseJson, schema);

/** HTML checkbox: present ("on") means true. */
export const checkbox = () => z.preprocess((value) => value === "on" || value === "true" || value === true, z.boolean());

export const idSchema = z.uuid("Invalid id");

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Slug is required")
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens");

export const requiredText = (label: string, max: number) =>
  z.string({ error: `${label} is required` }).trim().min(1, `${label} is required`).max(max, `${label} is too long (max ${max})`);

/** Optional text: empty input becomes null. */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Too long (max ${max})`)
    .optional()
    .transform((value) => (value ? value : null));

const isLink = (value: string) =>
  /^https?:\/\/\S+$/i.test(value) || /^\/(?!\/)\S*$/.test(value) || /^#\S*$/.test(value) || /^(mailto|tel):\S+$/i.test(value);

/** Absolute URL, site path (/contact), anchor, mailto: or tel:. */
export const linkSchema = z.string().trim().max(500).refine(isLink, "Enter a full URL (https://…) or a path starting with /");

export const optionalLink = () =>
  z
    .string()
    .trim()
    .max(500)
    .optional()
    .refine((value) => !value || isLink(value), "Enter a full URL (https://…) or a path starting with /")
    .transform((value) => (value ? value : null));

export const optionalUrl = () =>
  z
    .string()
    .trim()
    .max(500)
    .optional()
    .refine((value) => !value || /^https?:\/\/\S+$/i.test(value), "Enter a full URL starting with https://")
    .transform((value) => (value ? value : null));

export const imageRefSchema: z.ZodType<ImageRef> = z.object({
  src: z
    .string()
    .trim()
    .min(1, "Image URL is required")
    .max(1000)
    .refine((v) => /^https?:\/\/\S+$/i.test(v) || /^\/(?!\/)\S*$/.test(v), "Image must be a full URL or a /path"),
  alt: z.string().trim().max(300, "Alt text is too long"),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
  mediaId: z.uuid().nullable(),
  blur: z
    .string()
    .max(2000)
    .regex(/^data:image\/webp;base64,[A-Za-z0-9+/=]+$/)
    .nullable()
    .optional(),
});

export const imageField = () => json(imageRefSchema.nullable().optional().transform((v) => v ?? null));

export const videoRefSchema: z.ZodType<VideoRef> = z.object({
  src: z
    .string()
    .trim()
    .min(1, "Video is required")
    .max(1000)
    .refine((v) => /^https:\/\/\S+$/i.test(v) || /^\/(?!\/)\S*$/.test(v), "Video must be a full https:// URL or a /path"),
  title: z.string().trim().max(200, "Title is too long"),
  poster: imageRefSchema.nullable(),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
  mediaId: z.uuid().nullable(),
});

export const videoField = () => json(videoRefSchema.nullable().optional().transform((v) => v ?? null));

const markSchema = z.object({
  type: z.string().max(40),
  attrs: z.record(z.string(), z.unknown()).optional(),
});

export const richTextNodeSchema: z.ZodType<RichTextNode> = z.lazy(() =>
  z.object({
    type: z.string().max(40),
    attrs: z.record(z.string(), z.unknown()).optional(),
    content: z.array(richTextNodeSchema).optional(),
    marks: z.array(markSchema).optional(),
    text: z.string().optional(),
  }),
);

export const richTextSchema: z.ZodType<RichTextDoc> = z.object({
  type: z.literal("doc"),
  content: z.array(richTextNodeSchema).optional(),
});

export const richTextField = () => json(richTextSchema);

export const tagsField = (max = 20) =>
  json(z.array(z.string().trim().min(1).max(40, "Tags are max 40 characters")).max(max, `At most ${max} items`).default([]));

/** Datetime posted as an ISO string by DateTimeField; empty → null. */
/** A textarea with one item per line, e.g. a job's requirements. Blank lines are dropped. */
export const lineList = (label: string, maxItems: number, maxLength: number) =>
  z.preprocess(
    (value) =>
      typeof value === "string"
        ? value
            .split(/\r?\n/)
            .map((line) => line.replace(/^\s*[-•*]\s*/, "").trim())
            .filter(Boolean)
        : value,
    z
      .array(z.string().max(maxLength, `Keep each line under ${maxLength} characters.`))
      .max(maxItems, `${label}: up to ${maxItems} lines.`)
      .default([]),
  );

export const optionalDateTime = () =>
  z
    .string()
    .optional()
    .transform((value, ctx) => {
      if (!value) return null;
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) {
        ctx.addIssue({ code: "custom", message: "Invalid date" });
        return z.NEVER;
      }
      return date;
    });

/** yyyy-mm-dd from <input type="date">; empty → null. */
export const optionalDate = () =>
  z
    .string()
    .optional()
    .refine((v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v), "Invalid date")
    .transform((v) => (v ? v : null));

/** "12500", "12,500" or "£12,500.50" as a number of pounds, rounded to the penny. Empty → null. */
export const optionalPounds = (max = 9_999_999_999) =>
  z.preprocess(
    (value) => (typeof value === "string" ? value.replace(/[£,\s]/g, "") : value),
    z
      .union([z.string(), z.number()])
      .optional()
      .transform((value, ctx) => {
        if (value === undefined || value === "") return null;
        const amount = Number(value);
        if (!Number.isFinite(amount) || amount < 0 || amount > max) {
          ctx.addIssue({ code: "custom", message: "Enter an amount in pounds, e.g. 12500" });
          return z.NEVER;
        }
        return Math.round(amount * 100) / 100;
      }),
  );

export const seoFields = {
  seoTitle: optionalText(70),
  seoDescription: optionalText(170),
};
