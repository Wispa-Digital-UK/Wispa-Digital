import { emptyDoc } from "@/lib/rich-text";
import { isRecord } from "@/lib/utils";
import type { ImageRef, RichTextDoc, VideoRef } from "@/types/content";
import type { ContentValues } from "@/types/forms";
import type { FieldMap, FieldSpec } from "@/types/pages";

/** Empty value for a page field, matching what its editor expects. */
export function blankValue(spec: FieldSpec): unknown {
  switch (spec.kind) {
    case "image":
    case "video":
      return null;
    case "richtext":
      return emptyDoc();
    case "list":
      return [];
    case "select":
      return spec.options[0]?.value ?? "";
    default:
      return "";
  }
}

/** New list item with every field blank. */
export function blankItem(fields: FieldMap): ContentValues {
  return Object.fromEntries(Object.entries(fields).map(([key, spec]) => [key, blankValue(spec)]));
}

/*
 * Stored content is loosely typed; these read a value as the shape its
 * editor needs, falling back to the blank value.
 */

export const textValue = (value: unknown): string => (typeof value === "string" ? value : "");

export const imageValue = (value: unknown): ImageRef | null => (isRecord(value) ? (value as unknown as ImageRef) : null);

export const videoValue = (value: unknown): VideoRef | null => (isRecord(value) ? (value as unknown as VideoRef) : null);

export const richTextValue = (value: unknown): RichTextDoc =>
  isRecord(value) && value.type === "doc" ? (value as unknown as RichTextDoc) : emptyDoc();

export const listValue = (value: unknown): ContentValues[] => (Array.isArray(value) ? (value as ContentValues[]) : []);
