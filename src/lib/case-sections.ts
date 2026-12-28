import { z } from "zod";
import { caseSectionDefinitions, caseSectionHead, MAX_CASE_SECTIONS } from "@/config/case-sections";
import { blankItem } from "@/lib/page-content";
import { fieldsSchema, resolveFields } from "@/lib/page-fields";
import { isRecord } from "@/lib/utils";
import type { ImageRef, VideoRef } from "@/types/content";
import type { CaseBandTone, CaseSection, CaseSectionDraft, CaseSectionGroup, CaseSectionSettings, CaseSectionType } from "@/types/case-sections";
import type { FieldMap } from "@/types/pages";

export const caseSectionTypes = Object.keys(caseSectionDefinitions) as CaseSectionType[];

const isCaseSectionType = (value: unknown): value is CaseSectionType =>
  typeof value === "string" && Object.hasOwn(caseSectionDefinitions, value);

/** Every field a chapter of this type holds: the shared head, then its own. */
export function caseSectionFields(type: CaseSectionType): FieldMap {
  return { ...caseSectionHead, ...caseSectionDefinitions[type].fields };
}

/** Validates the chapters posted by the admin form. */
export const caseSectionsSchema = z
  .array(
    z.discriminatedUnion(
      "type",
      caseSectionTypes.map((type) =>
        z.object({ id: z.string().trim().min(1).max(64), type: z.literal(type), settings: fieldsSchema(caseSectionFields(type)), hidden: z.boolean().optional() }),
      ) as unknown as [z.ZodObject, ...z.ZodObject[]],
    ),
  )
  .max(MAX_CASE_SECTIONS, `At most ${MAX_CASE_SECTIONS} chapters`)
  .default([])
  .transform((sections) => sections as unknown as CaseSection[]);

/**
 * Reads stored chapters field by field over blank values, so a field added to a type later (or a value that
 * no longer validates) falls back instead of breaking the page. Chapters of a type that no longer exists are dropped.
 */
export function readCaseSections(stored: unknown): CaseSection[] {
  if (!Array.isArray(stored)) return [];
  return stored.flatMap((raw, index): CaseSection[] => {
    if (!isRecord(raw) || !isCaseSectionType(raw.type)) return [];
    const fields = caseSectionFields(raw.type);
    const settings = resolveFields(fields, blankItem(fields) as never, raw.settings);
    const id = typeof raw.id === "string" && raw.id ? raw.id : `section-${index + 1}`;
    return [{ id, type: raw.type, settings, ...(raw.hidden === true && { hidden: true }) } as CaseSection];
  });
}

const newId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`);

/** A new, empty chapter of the given type, as the admin editor holds it. */
export function blankCaseSection(type: CaseSectionType): CaseSectionDraft {
  return { id: newId(), type, settings: blankItem(caseSectionFields(type)) };
}

/** A chapter from only the values that matter, every other field blank: for seed content. */
export function caseSection<T extends CaseSectionType>(type: T, id: string, settings: Partial<CaseSectionSettings<T>>): CaseSection {
  return { id, type, settings: { ...blankItem(caseSectionFields(type)), ...settings } } as unknown as CaseSection;
}

export const padNumber = (n: number) => String(n).padStart(2, "0");

/**
 * Splits the chapters into numbered bands. A chapter with a heading opens a new band; one without joins the
 * band above it. Bands alternate light and dark, starting light under the dark hero. Hidden chapters are left out.
 */
export function groupCaseSections(sections: CaseSection[], first = 1): CaseSectionGroup[] {
  const groups: CaseSectionGroup[] = [];
  for (const section of sections) {
    if (section.hidden) continue;
    const current = groups.at(-1);
    if (current && !section.settings.title.trim()) {
      current.sections.push(section);
      continue;
    }
    const index = groups.length;
    const n = padNumber(first + index);
    const tone: CaseBandTone = (first + index) % 2 === 1 ? "light" : "dark";
    groups.push({ id: `chapter-${n}`, n, tone, head: section.settings, sections: [section] });
  }
  return groups;
}

/** A CSS aspect ratio for a frame: the chosen shape, else the media's own, else the fallback. */
export function frameRatio(ratio: string, media: Pick<ImageRef | VideoRef, "width" | "height"> | null | undefined, fallback = "16/9"): string {
  if (ratio && ratio !== "auto") return ratio;
  if (media?.width && media.height) return `${media.width}/${media.height}`;
  return fallback;
}

/** Only real colour values reach a style attribute. */
export const safeHex = (value: string): string | null => (/^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value.trim()) ? value.trim() : null);
