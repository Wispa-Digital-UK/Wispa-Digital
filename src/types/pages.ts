import type { ImageRef, RichTextDoc, VideoRef } from "@/types/content";

export interface BaseField {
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

export interface VideoField extends BaseField {
  kind: "video";
}

export interface RichTextField extends BaseField {
  kind: "richtext";
}

export interface SelectOptionSpec {
  value: string;
  label: string;
}

export interface SelectField extends BaseField {
  kind: "select";
  options: readonly SelectOptionSpec[];
}

export interface ListField<M extends FieldMap = FieldMap> extends BaseField {
  kind: "list";
  itemLabel: string;
  fields: M;
  min?: number;
  max?: number;
  /** The design depends on exactly these items: they can be edited but not added, removed or reordered. */
  fixed?: boolean;
}

export type FieldSpec = TextField | TextareaField | LinkField | ImageField | VideoField | RichTextField | SelectField | ListField;

export type FieldMap = { [key: string]: FieldSpec };

export type FieldValue<F> = F extends { kind: "text" | "textarea" | "link" | "select" }
  ? string
  : F extends { kind: "image" }
    ? ImageRef | null
    : F extends { kind: "video" }
      ? VideoRef | null
      : F extends { kind: "richtext" }
      ? RichTextDoc
      : F extends ListField<infer M>
        ? Array<FieldValues<M>>
        : never;

export type FieldValues<M extends FieldMap> = { [K in keyof M]: FieldValue<M[K]> };

export type FieldOptions<F> = Omit<F, "kind" | "label">;
