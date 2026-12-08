import { z } from "zod";
import { imageRefSchema, linkSchema, richTextSchema } from "@/lib/validations/common";
import type { ImageRef, RichTextDoc } from "@/types/content";

/*
 * Editable page content is described once, as plain serialisable data.
 * The same spec drives the admin form, the Zod validator and the TS types.
 */

interface BaseField {
  label: string;
  help?: string;
}

export interface TextField extends BaseField {
  kind: "text";
  max?: number;
  optional?: boolean;
}
export interface TextareaField extends BaseField {
  kind: "textarea";
  max?: number;
  rows?: number;
  optional?: boolean;
}
export interface LinkField extends BaseField {
  kind: "link";
  optional?: boolean;
}
export interface ImageField extends BaseField {
  kind: "image";
}
export interface RichTextField extends BaseField {
  kind: "richtext";
}
export interface ListField<M extends FieldMap = FieldMap> extends BaseField {
  kind: "list";
  itemLabel: string;
  fields: M;
  min?: number;
  max?: number;
}

export type FieldSpec = TextField | TextareaField | LinkField | ImageField | RichTextField | ListField;
export type FieldMap = { [key: string]: FieldSpec };

export interface FieldGroup<M extends FieldMap = FieldMap> {
  title: string;
  description?: string;
  fields: M;
}
export type GroupMap = { [key: string]: FieldGroup };

export type FieldValue<F> = F extends { kind: "text" | "textarea" | "link" }
  ? string
  : F extends { kind: "image" }
    ? ImageRef | null
    : F extends { kind: "richtext" }
      ? RichTextDoc
      : F extends ListField<infer M>
        ? Array<FieldValues<M>>
        : never;

export type FieldValues<M extends FieldMap> = { [K in keyof M]: FieldValue<M[K]> };
export type GroupValues<G extends GroupMap> = { [K in keyof G]: FieldValues<G[K]["fields"]> };

export interface PageDefinition<G extends GroupMap = GroupMap> {
  key: string;
  title: string;
  path: string;
  description: string;
  groups: G;
  defaults: GroupValues<G>;
}

type Opts<F> = Omit<F, "kind" | "label">;

/** Field builders: keep literal `kind`s so types can be inferred. */
export const f = {
  text: (label: string, opts: Opts<TextField> = {}): TextField => ({ kind: "text", label, ...opts }),
  textarea: (label: string, opts: Opts<TextareaField> = {}): TextareaField => ({ kind: "textarea", label, ...opts }),
  link: (label: string, opts: Opts<LinkField> = {}): LinkField => ({ kind: "link", label, ...opts }),
  image: (label: string, opts: Opts<ImageField> = {}): ImageField => ({ kind: "image", label, ...opts }),
  richtext: (label: string, opts: Opts<RichTextField> = {}): RichTextField => ({ kind: "richtext", label, ...opts }),
  list: <M extends FieldMap>(
    label: string,
    itemLabel: string,
    fields: M,
    opts: Omit<ListField<M>, "kind" | "label" | "itemLabel" | "fields"> = {},
  ): ListField<M> => ({ kind: "list", label, itemLabel, fields, ...opts }),
};

export function definePage<const G extends GroupMap>(definition: PageDefinition<G>): PageDefinition<G> {
  return definition;
}

/** Shared SEO group added to every editable page. */
export const seoGroup = {
  title: "SEO",
  description: "Leave blank to use the defaults from Site Settings.",
  fields: {
    metaTitle: f.text("Meta title", { max: 70, optional: true }),
    metaDescription: f.textarea("Meta description", { max: 170, rows: 2, optional: true }),
    ogImage: f.image("Social share image", { help: "1200 × 630 works best." }),
  },
} satisfies FieldGroup;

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
    case "richtext":
      return richTextSchema;
    case "list":
      return z
        .array(fieldsSchema(field.fields))
        .min(field.min ?? 0, `Add at least ${field.min ?? 0} ${field.itemLabel.toLowerCase()}(s)`)
        .max(field.max ?? 30, `At most ${field.max ?? 30} items`);
  }
}

function fieldsSchema(fields: FieldMap) {
  return z.object(Object.fromEntries(Object.entries(fields).map(([key, spec]) => [key, fieldSchema(spec)])));
}

export function groupsSchema(groups: GroupMap) {
  return z.object(
    Object.fromEntries(Object.entries(groups).map(([key, group]) => [key, fieldsSchema(group.fields)])),
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Merges stored JSON over the config defaults field by field, so a field added
 * to the spec later (or an invalid stored value) falls back to its default.
 */
export function resolveContent<G extends GroupMap>(definition: PageDefinition<G>, stored: unknown): GroupValues<G> {
  const storedGroups = isRecord(stored) ? stored : {};
  const result: Record<string, Record<string, unknown>> = {};

  for (const [groupKey, group] of Object.entries(definition.groups)) {
    const storedGroup = isRecord(storedGroups[groupKey]) ? storedGroups[groupKey] : {};
    const defaults = definition.defaults[groupKey] as Record<string, unknown>;
    result[groupKey] = {};
    for (const [fieldKey, spec] of Object.entries(group.fields)) {
      const parsed = fieldSchema(spec).safeParse(storedGroup[fieldKey]);
      result[groupKey][fieldKey] = parsed.success ? parsed.data : defaults[fieldKey];
    }
  }

  return result as GroupValues<G>;
}
