import type { Metadata } from "next";
import { z } from "zod";
import { pageTemplates } from "@/config/pages";
import { renamedSections, sectionDefinitions } from "@/config/sections";
import { fieldsSchema, resolveFields, seoFields } from "@/lib/page-fields";
import { isRecord } from "@/lib/utils";
import type {
  PageDocument,
  PageKey,
  PageSeo,
  PageTemplate,
  SectionContent,
  SectionDefinition,
  SectionInstance,
  SectionRun,
  SectionTone,
  SectionType,
} from "@/types/page-builder";
import type { FieldMap, FieldValues } from "@/types/pages";

/*
 * Pure helpers shared by the public pages, the editor and the save action:
 * templates → default documents, stored JSON → a safe document, and a document → numbered runs to render.
 */

export function definePageTemplate<const A extends SectionType>(template: PageTemplate<A>): PageTemplate<A> {
  return template;
}

export const pageKeys = Object.keys(pageTemplates) as PageKey[];

export const isPageKey = (value: string): value is PageKey => Object.hasOwn(pageTemplates, value);

export const isSectionType = (value: unknown): value is SectionType =>
  typeof value === "string" && Object.hasOwn(sectionDefinitions, value);

export const pageTemplate = (key: PageKey): PageTemplate => pageTemplates[key];

export const sectionDefinition = (type: SectionType): SectionDefinition => sectionDefinitions[type] as SectionDefinition;

const TONES: readonly SectionTone[] = ["dark", "light"];

const BLANK_SEO: PageSeo = { metaTitle: "", metaDescription: "", ogImage: null };

/** A section's starting content on this page: its own defaults, then the page template's overrides. */
export function sectionDefaults(key: PageKey, type: SectionType): Record<string, unknown> {
  const seed = pageTemplate(key).sections.find((s) => s.type === type);
  return structuredClone({ ...sectionDefinition(type).defaults, ...seed?.settings });
}

/** A section's content as saved on a page, shown or hidden, or the page's defaults when it has none. */
export function pageSectionContent<T extends SectionType>(document: PageDocument, key: PageKey, type: T): SectionContent<T> {
  const saved = document.sections.find((s) => s.type === type);
  return (saved?.settings ?? sectionDefaults(key, type)) as SectionContent<T>;
}

/** A new section instance with this page's default content. */
export function createSection(key: PageKey, type: SectionType, id: string): SectionInstance {
  const seed = pageTemplate(key).sections.find((s) => s.type === type);
  return { id, type, hidden: false, tone: seed?.tone ?? sectionDefinition(type).tone, settings: sectionDefaults(key, type) };
}

/** The page as its template lays it out: used until it is first saved, and by "Reset to defaults". */
export function defaultDocument(key: PageKey): PageDocument {
  return {
    sections: pageTemplate(key).sections.map((seed) => createSection(key, seed.type, seed.id)),
    seo: { ...BLANK_SEO },
  };
}

/** An id for a new section of `type` that no other section on the page uses. */
export function newSectionId(type: string, sections: ReadonlyArray<{ id: string }>): string {
  const base = type.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
  const taken = new Set(sections.map((s) => s.id));
  let id = base;
  for (let i = 2; taken.has(id); i++) id = `${base}-${i}`;
  return id;
}

/** Section types the page allows that aren't on it yet. Each type appears once per page (sections own their DOM ids). */
export function addableSections(key: PageKey, sections: SectionInstance[]): SectionType[] {
  const used = new Set(sections.map((s) => s.type));
  return pageTemplate(key).allowed.filter((type) => !used.has(type));
}

/** A stored section of a renamed type, moved to its new type. Its old settings don't fit the new fields. */
function upgradeSection(raw: unknown): unknown {
  if (!isRecord(raw) || typeof raw.type !== "string" || !Object.hasOwn(renamedSections, raw.type)) return raw;
  return { ...raw, type: renamedSections[raw.type], settings: {} };
}

/**
 * Reads a stored document defensively: unknown or disallowed sections are dropped, and each
 * setting falls back to its default when it's missing or no longer valid. Never throws.
 */
export function resolveDocument(key: PageKey, stored: unknown): PageDocument {
  if (!isRecord(stored) || !Array.isArray(stored.sections)) return defaultDocument(key);
  const allowed = new Set<SectionType>(pageTemplate(key).allowed);
  const ids = new Set<string>();
  const types = new Set<SectionType>();
  const sections: SectionInstance[] = [];

  for (const entry of stored.sections) {
    const raw = upgradeSection(entry);
    if (!isRecord(raw) || typeof raw.id !== "string" || !isSectionType(raw.type) || !allowed.has(raw.type)) continue;
    if (ids.has(raw.id) || types.has(raw.type)) continue;
    ids.add(raw.id);
    types.add(raw.type);
    const definition = sectionDefinition(raw.type);
    const settings = definition.upgrade && isRecord(raw.settings) ? definition.upgrade(raw.settings) : raw.settings;
    sections.push({
      id: raw.id,
      type: raw.type,
      hidden: raw.hidden === true,
      tone: TONES.includes(raw.tone as SectionTone) ? (raw.tone as SectionTone) : definition.tone,
      settings: resolveFields(definition.fields, sectionDefaults(key, raw.type) as FieldValues<FieldMap>, settings),
    });
  }

  return { sections, seo: resolveFields(seoFields, BLANK_SEO, stored.seo) as PageSeo };
}

const SECTION_ID = /^(?!seo$)[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Validates a document from the editor before it's saved. Errors are keyed
 * `<section id>.<field>` (or `seo.<field>`), the paths the editor's fields use.
 */
export function parseDocument(key: PageKey, input: unknown): PageDocument {
  const allowed = pageTemplate(key).allowed as [SectionType, ...SectionType[]];
  const structure = z
    .object({
      sections: z
        .array(
          z.object({
            id: z.string().max(40).regex(SECTION_ID, "Invalid section id"),
            type: z.enum(allowed),
            hidden: z.boolean(),
            tone: z.enum(TONES as [SectionTone, ...SectionTone[]]),
            settings: z.record(z.string(), z.unknown()),
          }),
        )
        .max(30, "A page can hold at most 30 sections")
        .refine((list) => new Set(list.map((s) => s.id)).size === list.length, "Two sections share an id")
        .refine((list) => new Set(list.map((s) => s.type)).size === list.length, "A section type can appear once per page"),
      seo: z.unknown(),
    })
    .parse(input);

  const values = z
    .object({
      ...Object.fromEntries(structure.sections.map((s) => [s.id, fieldsSchema(sectionDefinition(s.type).fields)])),
      seo: fieldsSchema(seoFields),
    })
    .parse({ ...Object.fromEntries(structure.sections.map((s) => [s.id, s.settings])), seo: structure.seo }) as Record<string, Record<string, unknown>>;

  return {
    sections: structure.sections.map((s) => ({ ...s, settings: values[s.id] })),
    seo: values.seo as unknown as PageSeo,
  };
}

/**
 * Visible sections, numbered in order ("01", "02"…) and grouped into runs of one tone.
 * Numbers follow the order on the page, so reordering or hiding a section renumbers the rest.
 */
export function sectionRuns(document: PageDocument): SectionRun[] {
  const runs: SectionRun[] = [];
  let next = 1;
  for (const section of document.sections) {
    if (section.hidden) continue;
    const { numbers } = sectionDefinition(section.type);
    const count = typeof numbers === "function" ? numbers(section.settings as never) : numbers;
    const rendered = { id: section.id, type: section.type, n: count > 0 ? String(next).padStart(2, "0") : "", content: section.settings };
    next += count;
    const last = runs.at(-1);
    if (last?.tone === section.tone) last.sections.push(rendered);
    else runs.push({ tone: section.tone, sections: [rendered] });
  }
  return runs;
}

/** Page metadata: the page's SEO settings over its template's defaults. */
export function pageMetadata(key: PageKey, seo: PageSeo): Metadata {
  const defaults = pageTemplate(key).seo;
  const title = seo.metaTitle || defaults.metaTitle;
  const description = seo.metaDescription || defaults.metaDescription;
  return {
    // The home page's title is complete on its own; other pages get the site name from the layout's template.
    title: key === "home" ? { absolute: title } : title,
    description,
    openGraph: seo.ogImage ? { images: [{ url: seo.ogImage.src, alt: seo.ogImage.alt }] } : undefined,
  };
}
