import type { caseSectionDefinitions, caseSectionHead } from "@/config/case-sections";
import type { ContentValues } from "@/types/forms";
import type { FieldMap, FieldValues } from "@/types/pages";

/** One kind of case study chapter: its name in the admin and the fields it holds. */
export interface CaseSectionDefinition<M extends FieldMap> {
  label: string;
  description: string;
  fields: M;
}

export type CaseSectionType = keyof typeof caseSectionDefinitions;

export type CaseSectionHead = FieldValues<typeof caseSectionHead>;

/** A chapter's values: the shared head plus its own fields. */
export type CaseSectionSettings<T extends CaseSectionType> = CaseSectionHead & FieldValues<(typeof caseSectionDefinitions)[T]["fields"]>;

/** A chapter as stored on the case study and passed to its component. */
export type CaseSection = { [T in CaseSectionType]: { id: string; type: T; settings: CaseSectionSettings<T> } }[CaseSectionType];

export type CaseSectionOf<T extends CaseSectionType> = Extract<CaseSection, { type: T }>;

/** A chapter while it is being edited: values stay loose until the server validates them. */
export interface CaseSectionDraft {
  id: string;
  type: CaseSectionType;
  settings: ContentValues;
}

export type CaseBandTone = "light" | "dark";

/** One numbered band on the page: a head and the chapters that continue under it. */
export interface CaseSectionGroup {
  id: string;
  n: string;
  tone: CaseBandTone;
  head: CaseSectionHead;
  sections: CaseSection[];
}
