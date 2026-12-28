import type { ComponentType, ReactNode } from "react";
import type { pageTemplates } from "@/config/pages";
import type { sectionDefinitions } from "@/config/sections";
import type { ImageRef } from "@/types/content";
import type { BlogPost, CaseStudy, JobOpening, Service, TeamMember, Technology, Testimonial } from "@/types/models/content";
import type { FieldMap, FieldValues } from "@/types/pages";

/*
 * Pages are built from sections, the way a Shopify theme is: each page has an ordered
 * list of section instances, and each instance has its own settings, tone and visibility.
 */

/** A dark section sits on the page colour; light ones are grouped into a white band. */
export type SectionTone = "dark" | "light";

/** Icon shown beside a section in the editor's list. */
export type SectionIcon =
  | "hero"
  | "statement"
  | "logos"
  | "commerce"
  | "services"
  | "ai"
  | "work"
  | "blog"
  | "deliverables"
  | "process"
  | "studio"
  | "quote"
  | "faq"
  | "contact"
  | "principles"
  | "departments"
  | "team"
  | "careers"
  | "form"
  | "story"
  | "media"
  | "gallery"
  | "compare"
  | "film";

export interface SectionDefinition<M extends FieldMap = FieldMap> {
  label: string;
  /** One line in the editor's "Add section" menu. */
  description: string;
  icon: SectionIcon;
  /**
   * How many section numbers ("01", "02"…) this section takes. 0 for unnumbered sections
   * such as heroes; a function when the count depends on the content, e.g. one per case study.
   */
  numbers: number | ((content: FieldValues<M>) => number);
  /** Tone a new instance starts with. */
  tone: SectionTone;
  fields: M;
  defaults: FieldValues<M>;
  /** Moves settings saved under older fields to the current ones. Runs on every read, so it must leave current settings alone. */
  upgrade?: (stored: Record<string, unknown>) => Record<string, unknown>;
}

export type SectionDefinitions = typeof sectionDefinitions;

export type SectionType = keyof SectionDefinitions;

/** Resolved settings of one section type, as its component receives them. */
export type SectionContent<T extends SectionType> = FieldValues<SectionDefinitions[T]["fields"]>;

/** Props of every section component. */
export interface SectionProps<T extends SectionType> {
  content: SectionContent<T>;
  /** First section number, e.g. "04"; "" for unnumbered sections. */
  n: string;
}

export type SectionComponent<T extends SectionType> = ComponentType<SectionProps<T>>;

/** Components for a set of section types: each page passes the ones it allows. */
export type SectionComponents<T extends SectionType = SectionType> = { [K in T]: SectionComponent<K> };

/** One section on a page, as stored. */
export interface SectionInstance {
  /** Stable id, so the editor can select and reorder it. Also the DOM anchor of the section's frame in the preview. */
  id: string;
  type: SectionType;
  hidden: boolean;
  tone: SectionTone;
  settings: Record<string, unknown>;
}

export interface PageSeo {
  metaTitle: string;
  metaDescription: string;
  ogImage: ImageRef | null;
}

/** A page's stored document: its sections in order, and its SEO settings. */
export interface PageDocument {
  sections: SectionInstance[];
  seo: PageSeo;
}

/** A section in a page template's default layout; settings override the section's own defaults. */
export type SectionSeed = {
  [T in SectionType]: { id: string; type: T; tone?: SectionTone; settings?: Partial<SectionContent<T>> };
}[SectionType];

export interface PageTemplate<A extends SectionType = SectionType> {
  title: string;
  path: string;
  description: string;
  /** Section types this page can hold. The page's route imports exactly these components. */
  allowed: readonly A[];
  /** Default layout, used until the page is first saved and by "Reset to defaults". */
  sections: readonly SectionSeed[];
  seo: { metaTitle: string; metaDescription: string };
}

export type PageTemplates = typeof pageTemplates;

export type PageKey = keyof PageTemplates;

/** Section types a page allows. */
export type AllowedSection<K extends PageKey> = PageTemplates[K]["allowed"][number];

/** A visible section, numbered and ready to render. */
export interface RenderedSection {
  id: string;
  type: SectionType;
  n: string;
  content: Record<string, unknown>;
}

/** Consecutive sections that share a tone; light runs render inside one white band. */
export interface SectionRun {
  tone: SectionTone;
  sections: RenderedSection[];
}

export interface PageSectionsProps {
  runs: SectionRun[];
  components: Partial<SectionComponents>;
  /** Wraps each section; the editor's preview uses it to outline and select sections. */
  frame?: ComponentType<{ id: string; children: ReactNode }>;
}

/** One section of a page, as the Pages list draws it in the page's thumbnail. */
export interface PageSectionSummary {
  id: string;
  label: string;
  tone: SectionTone;
  hidden: boolean;
}

export interface PageSummary {
  key: PageKey;
  updatedAt: Date | null;
  updatedByName: string | null;
  sections: PageSectionSummary[];
  /** A meta title or description of its own, rather than the template's. */
  customSeo: boolean;
  hasShareImage: boolean;
}

/* ── Editor ↔ preview messages (postMessage, same origin) ── */

export type PreviewMessage =
  | { type: "wispa:preview-ready" }
  | { type: "wispa:select"; id: string }
  /** A link was double-clicked: open the customizer of what it leads to. `client` is set on a case study card. */
  | { type: "wispa:open"; path: string; client?: string };

export type EditorMessage<D = PageDocument> =
  | { type: "wispa:document"; document: D }
  | { type: "wispa:focus"; id: string | null };

/** Published collections the sections that list them read, as the editor's preview receives them. */
export interface SectionCollections {
  team: TeamMember[];
  testimonials: Testimonial[];
  technologies: Technology[];
  caseStudies: CaseStudy[];
  services: Service[];
  posts: BlogPost[];
  jobs: JobOpening[];
}

export interface SectionCollectionsProviderProps {
  value: SectionCollections;
  children: ReactNode;
}
