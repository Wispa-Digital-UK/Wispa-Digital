import { z } from "zod";
import { casePartDefinitions, caseSettingsFields } from "@/config/case-parts";
import { caseSectionDefinitions, MAX_CASE_SECTIONS } from "@/config/case-sections";
import { standardChapters, standardDeliverables, standardFacts, standardFigure } from "@/config/case-template";
import { caseSectionFields, caseSectionTypes } from "@/lib/case-sections";
import { blankItem, blankValue, listValue, textValue } from "@/lib/page-content";
import { newSectionId } from "@/lib/page-builder";
import { fieldsSchema } from "@/lib/page-fields";
import { caseStudySchema } from "@/lib/validations/content";
import type { CaseDocument, CaseEditorSection, CaseEditorSettings, CaseEditorType, CasePartDefinition, CasePartType } from "@/types/case-editor";
import type { CaseSection } from "@/types/case-sections";
import type { RichTextDoc } from "@/types/content";
import type { ContentValues } from "@/types/forms";
import type { CaseStudy } from "@/types/models/content";
import type { FieldMap, FieldSpec } from "@/types/pages";
import type { CaseStudyInput } from "@/types/validations";

/*
 * A case study ⇄ the document its customizer edits. Pure, so the editor, its preview and the save action share it.
 */

const parts: Record<CasePartType, CasePartDefinition> = casePartDefinitions;
const partTypes = Object.keys(casePartDefinitions) as CasePartType[];
const editorTypes = [...partTypes, ...caseSectionTypes] as [CaseEditorType, ...CaseEditorType[]];

const isPart = (type: CaseEditorType): type is CasePartType => Object.hasOwn(casePartDefinitions, type);

/** Chapters can be reordered and hidden; the parts around them keep their place. */
export const isChapter = (section: CaseEditorSection): boolean => !isPart(section.type);

export function caseEditorDefinition(type: CaseEditorType): CasePartDefinition {
  return isPart(type) ? parts[type] : { ...caseSectionDefinitions[type], fields: caseSectionFields(type) };
}

/** A section's name in the editor: a chapter's own heading tells two of the same type apart. */
export function caseSectionLabel({ type, settings }: CaseEditorSection): string {
  const heading = isPart(type) ? "" : textValue(settings.title).replace(/\*/g, "").trim();
  return heading || caseEditorDefinition(type).label;
}

/* ── Case study → document ── */

/** The key of a single-field list, whose items are stored as bare values. */
const bareKey = (spec: FieldSpec): string | null => {
  if (spec.kind !== "list") return null;
  const keys = Object.keys(spec.fields);
  return keys.length === 1 ? keys[0] : null;
};

function toSetting(spec: FieldSpec, stored: unknown): unknown {
  const key = bareKey(spec);
  if (key && Array.isArray(stored)) return stored.map((value) => ({ [key]: value }));
  if (stored === null || stored === undefined) return blankValue(spec);
  return typeof stored === "number" ? String(stored) : stored;
}

const toSettings = (fields: FieldMap, item: CaseStudy): ContentValues =>
  Object.fromEntries(Object.entries(fields).map(([key, spec]) => [key, toSetting(spec, item[key as keyof CaseStudy])]));

const part = (type: CasePartType, item: CaseStudy): CaseEditorSection => ({ id: type, type, hidden: false, settings: toSettings(parts[type].fields, item) });

const chapter = ({ id, type, hidden, settings }: CaseSection): CaseEditorSection => ({
  id,
  type,
  hidden: hidden === true,
  settings: settings as unknown as ContentValues,
});

/** True when a list has items, or a rich text document more than an empty line. */
const isFilled = (value: unknown[] | RichTextDoc): boolean =>
  Array.isArray(value) ? value.length > 0 : Boolean(value?.content?.some((node) => node.type !== "paragraph" || node.content?.length));

/** The case study as its customizer opens it. The story and the deliverables are listed when they have content. */
export function caseDocument(item: CaseStudy): CaseDocument {
  const chapters = item.sections.map(chapter);
  const hasStory = [item.metrics, item.challenge, item.solution, item.results, item.gallery].some(isFilled);
  return {
    sections: [part("hero", item), ...(hasStory ? [part("story", item)] : []), ...chapters, ...(isFilled(item.scope) ? [part("deliverables", item)] : [])],
    page: { ...toSettings(caseSettingsFields, item), isPublished: item.isPublished, isFeatured: item.isFeatured },
  };
}

/* ── Document → case study ── */

function toStored(spec: FieldSpec, value: unknown): unknown {
  const key = bareKey(spec);
  return key ? listValue(value).map((entry) => entry[key]).filter(Boolean) : value;
}

const toValues = (fields: FieldMap, settings: ContentValues): ContentValues =>
  Object.fromEntries(Object.entries(fields).map(([key, spec]) => [key, toStored(spec, settings[key])]));

/** Every property the document edits, by name. A part that was removed is blank. */
function caseValues({ sections, page }: CaseDocument): ContentValues {
  const values = partTypes.map((type) => {
    const { fields } = parts[type];
    return toValues(fields, sections.find((section) => section.type === type)?.settings ?? blankItem(fields));
  });
  const chapters = sections.filter(isChapter).map(({ id, type, hidden, settings }) => ({ id, type, settings, ...(hidden && { hidden }) }));
  return {
    ...Object.assign({}, ...values),
    ...toValues(caseSettingsFields, page),
    isPublished: page.isPublished,
    isFeatured: page.isFeatured,
    sections: chapters as unknown as CaseSection[],
  };
}

/** The case study as the preview draws it, half-typed values included. Empty text reads the same as none on the page. */
export const previewCaseStudy = (item: CaseStudy, document: CaseDocument): CaseStudy => ({ ...item, ...caseValues(document) }) as CaseStudy;

/* ── Editing ── */

/** The kinds of section that can be added now: the parts the page is missing, then every chapter type. */
export function addableCaseSections(sections: CaseEditorSection[]): CaseEditorType[] {
  const missing = partTypes.filter((type) => !sections.some((section) => section.type === type));
  return [...missing, ...(sections.filter(isChapter).length < MAX_CASE_SECTIONS ? caseSectionTypes : [])];
}

/** A blank section and where it goes: parts in their own place, a chapter after the selected section. */
export function newCaseSection(type: CaseEditorType, sections: CaseEditorSection[], selectedIndex: number): { section: CaseEditorSection; index: number } {
  const section = { id: isPart(type) ? type : newSectionId(type, sections), type, hidden: false, settings: blankItem(caseEditorDefinition(type).fields) };
  const from = sections.some((s) => s.type === "story") ? 2 : 1; // after the hero, and the story when there is one
  const to = from + sections.filter(isChapter).length;
  if (type === "story") return { section, index: 1 };
  if (type === "deliverables") return { section, index: to };
  return { section, index: selectedIndex < 0 ? to : Math.min(Math.max(selectedIndex + 1, from), to) };
}

/**
 * Gives a case study without chapters the standard layout: its chapters, the deliverables, and the hero's figure label
 * and facts. Anything already filled in stays.
 */
export function withStandardLayout(sections: CaseEditorSection[]): CaseEditorSection[] {
  const kept = sections.map((section) => {
    if (section.type !== "hero") return section;
    const { heroFigure, facts, engagement } = section.settings;
    const filled = { heroFigure: heroFigure || standardFigure, facts: listValue(facts).length ? facts : standardFacts(textValue(engagement)) };
    return { ...section, settings: { ...section.settings, ...filled } };
  });
  const deliverables = kept.filter((s) => s.type === "deliverables");
  const scope = standardDeliverables.map((text) => ({ text }));
  return [
    ...kept.filter((s) => s.type !== "deliverables"),
    ...structuredClone(standardChapters).map(chapter),
    ...(deliverables.length ? deliverables : [{ id: "deliverables", type: "deliverables", hidden: false, settings: { scope } } as const]),
  ];
}

/**
 * A new, unpublished case study from its card on the Case studies page, with the standard layout. The summary is
 * required, so it starts as the title.
 */
export function caseStudyFromCard(card: ContentValues, slug: string): CaseStudyInput {
  const hero = {
    ...blankItem(parts.hero.fields),
    clientName: card.client,
    title: card.title,
    summary: textValue(card.title).replace(/\*/g, ""),
    engagement: card.kind,
    heroVideo: card.video,
  };
  return parseCaseDocument({
    sections: withStandardLayout([{ id: "hero", type: "hero", hidden: false, settings: hero }]),
    page: { ...blankItem(caseSettingsFields), slug, tags: card.tags, isPublished: false, isFeatured: false },
  });
}

/* ── Saving ── */

const SECTION_ID = /^(?!page$)[\w-]+$/;

const structureSchema = z.object({
  sections: z
    .array(
      z.object({
        id: z.string().max(64).regex(SECTION_ID, "Invalid section id"),
        type: z.enum(editorTypes),
        hidden: z.boolean(),
        settings: z.record(z.string(), z.unknown()),
      }),
    )
    .max(MAX_CASE_SECTIONS + partTypes.length, `At most ${MAX_CASE_SECTIONS} chapters`)
    .refine((list) => new Set(list.map((s) => s.id)).size === list.length, "Two sections share an id")
    .refine((list) => partTypes.every((type) => list.filter((s) => s.type === type).length <= 1), "Each part can appear once"),
  page: z.looseObject({ isPublished: z.boolean(), isFeatured: z.boolean() }),
});

/** Where a case study property is edited, so its error shows on that field. */
export const caseFieldPath = (field: string): string => `${partTypes.find((type) => Object.hasOwn(parts[type].fields, field)) ?? "page"}.${field}`;

/**
 * Validates a document from the customizer: each section against its fields, then the whole against the same schema
 * as the case study form. Errors are keyed `<section id>.<field>` (or `page.<field>`), the paths the editor uses.
 */
export function parseCaseDocument(input: unknown): CaseStudyInput {
  const { sections, page } = structureSchema.parse(input);
  const settings = z
    .object({
      ...Object.fromEntries(sections.map((s) => [s.id, fieldsSchema(caseEditorDefinition(s.type).fields)])),
      hero: fieldsSchema(parts.hero.fields),
      page: fieldsSchema(caseSettingsFields),
    })
    .parse({ ...Object.fromEntries(sections.map((s) => [s.id, s.settings])), page }) as Record<string, ContentValues>;

  const result = caseStudySchema.safeParse(
    caseValues({
      sections: sections.map((s) => ({ ...s, settings: settings[s.id] })),
      page: { ...settings.page, isPublished: page.isPublished, isFeatured: page.isFeatured } as CaseEditorSettings,
    }),
  );
  if (result.success) return result.data;
  throw new z.ZodError(result.error.issues.map((issue) => ({ ...issue, path: [...caseFieldPath(String(issue.path[0])).split("."), ...issue.path.slice(1)] })));
}
