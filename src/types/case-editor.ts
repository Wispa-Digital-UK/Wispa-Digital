import type { casePartDefinitions } from "@/config/case-parts";
import type { CaseSectionType } from "@/types/case-sections";
import type { EditorLinkGroup } from "@/types/editor";
import type { ContentValues } from "@/types/forms";
import type { CaseStudy, Service } from "@/types/models/content";
import type { SectionContent, SectionIcon } from "@/types/page-builder";
import type { FieldMap } from "@/types/pages";

/** What the customizer shows for one kind of section, and the fields it holds. */
export interface CasePartDefinition<M extends FieldMap = FieldMap> {
  label: string;
  description: string;
  icon: SectionIcon;
  fields: M;
}

/** The parts around the chapters. Each appears once, in its own place. */
export type CasePartType = keyof typeof casePartDefinitions;

export type CaseEditorType = CasePartType | CaseSectionType;

/** One section of a case study while it is edited: a part of the page, or a chapter. */
export interface CaseEditorSection {
  id: string;
  type: CaseEditorType;
  hidden: boolean;
  settings: ContentValues;
}

export interface CaseEditorSettings extends ContentValues {
  isPublished: boolean;
  isFeatured: boolean;
}

/** A case study as its customizer holds it: hero, story, chapters and deliverables in page order, then its settings. */
export interface CaseDocument {
  sections: CaseEditorSection[];
  page: CaseEditorSettings;
}

export interface CaseStudyEditorProps {
  item: CaseStudy;
  links: EditorLinkGroup[];
}

export interface CaseSettingsProps {
  settings: CaseEditorSettings;
  /** The case study's public address, or null while it is a draft. */
  liveHref: string | null;
  onChange: (key: string, value: unknown) => void;
  onNavigate: (href: string) => void;
}

export interface CasePreviewCanvasProps {
  item: CaseStudy;
  /** Published case studies, for the "Next case study" card. */
  cases: CaseStudy[];
  services: Service[];
  contact: SectionContent<"contact">;
}

export interface PreviewCaseStudyProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}
