import { z } from "zod";
import { isRecord } from "@/lib/utils";
import { imageRefSchema, linkSchema, richTextSchema, videoRefSchema } from "@/lib/validations/common";
import type { SectionDefinition } from "@/types/page-builder";
import type {
  FieldMap,
  FieldOptions,
  FieldSpec,
  FieldValues,
  ImageField,
  LinkField,
  ListField,
  RichTextField,
  SelectField,
  TextareaField,
  TextField,
  VideoField,
} from "@/types/pages";

/*
 * Editable content is described once, as plain serialisable data.
 * The same spec drives the editor's inputs, the Zod validator and the TS types.
 */

/** Field builders: keep literal `kind`s so types can be inferred. */
export const f = {
  text: (label: string, opts: FieldOptions<TextField> = {}): TextField => ({ kind: "text", label, ...opts }),
  textarea: (label: string, opts: FieldOptions<TextareaField> = {}): TextareaField => ({ kind: "textarea", label, ...opts }),
  link: (label: string, opts: FieldOptions<LinkField> = {}): LinkField => ({ kind: "link", label, ...opts }),
  image: (label: string, opts: FieldOptions<ImageField> = {}): ImageField => ({ kind: "image", label, ...opts }),
  video: (label: string, opts: FieldOptions<VideoField> = {}): VideoField => ({ kind: "video", label, ...opts }),
  richtext: (label: string, opts: FieldOptions<RichTextField> = {}): RichTextField => ({ kind: "richtext", label, ...opts }),
  select: (label: string, options: SelectField["options"], opts: Omit<FieldOptions<SelectField>, "options"> = {}): SelectField => ({
    kind: "select",
    label,
    options,
    ...opts,
  }),
  list: <M extends FieldMap>(
    label: string,
    itemLabel: string,
    fields: M,
    opts: Omit<ListField<M>, "kind" | "label" | "itemLabel" | "fields"> = {},
  ): ListField<M> => ({ kind: "list", label, itemLabel, fields, ...opts }),
};

/** A section type: its editor label, numbering, default tone, fields and default content. */
export function defineSection<const M extends FieldMap>(definition: SectionDefinition<M>): SectionDefinition<M> {
  return definition;
}

/** Help text for headings that support an accent: `*growth.*` renders in the accent colour. */
export const ACCENT_HELP = "Wrap words in *asterisks* to show them in the accent colour.";

/** SEO settings every page has. Blank fields fall back to the page's defaults. */
export const seoFields = {
  metaTitle: f.text("Meta title", { max: 70, optional: true }),
  metaDescription: f.textarea("Meta description", { max: 170, rows: 3, optional: true }),
  ogImage: f.image("Social share image", { help: "1200 × 630 works best." }),
} satisfies FieldMap;

export function fieldSchema(field: FieldSpec): z.ZodType {
  switch (field.kind) {
    case "text":
    case "textarea": {
      const max = field.max ?? (field.kind === "text" ? 200 : 2000);
      const base = z.string().trim().max(max, `${field.label} is too long (max ${max})`);
      return field.optional ? base : base.min(1, `${field.label} is required`);
    }
    case "link":
      return field.optional ? z.union([z.literal(""), linkSchema]) : linkSchema;
    case "image":
      return imageRefSchema.nullable();
    case "video":
      return videoRefSchema.nullable();
    case "richtext":
      return richTextSchema;
    case "select":
      return z.enum(field.options.map((option) => option.value) as [string, ...string[]], `Choose a ${field.label.toLowerCase()}`);
    case "list":
      return z
        .array(fieldsSchema(field.fields))
        .min(field.min ?? 0, `Add at least ${field.min ?? 0} ${field.itemLabel.toLowerCase()}(s)`)
        .max(field.max ?? 30, `At most ${field.max ?? 30} items`);
  }
}

export function fieldsSchema(fields: FieldMap) {
  return z.object(Object.fromEntries(Object.entries(fields).map(([key, spec]) => [key, fieldSchema(spec)])));
}

/**
 * Reads stored values field by field over the defaults, so a field added to the
 * spec later (or an invalid stored value) falls back to its default.
 */
export function resolveFields<M extends FieldMap>(fields: M, defaults: FieldValues<M>, stored: unknown): FieldValues<M> {
  const values = isRecord(stored) ? stored : {};
  const result: Record<string, unknown> = {};
  for (const [key, spec] of Object.entries(fields)) {
    const parsed = fieldSchema(spec).safeParse(values[key]);
    result[key] = parsed.success ? parsed.data : defaults[key];
  }
  return result as FieldValues<M>;
}
