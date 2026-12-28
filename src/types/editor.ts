import type { ReactNode } from "react";
import type { ActionResult, FieldErrors } from "@/types/actions";
import type { ContentValues } from "@/types/forms";
import type { PageDocument, PageKey, PageSeo, SectionCollections, SectionIcon, SectionTone } from "@/types/page-builder";
import type { FieldMap } from "@/types/pages";

/*
 * The full-screen editor. Pages and case studies share it: each brings its own document, whose sections
 * the editor lists, previews and saves, and its own settings panels.
 */

export interface EditorSection {
  id: string;
  hidden: boolean;
  settings: ContentValues;
}

/** Any document the editor can hold. */
export interface EditableDocument {
  sections: EditorSection[];
}

export type SectionOf<D extends EditableDocument> = D["sections"][number];

/** Width the preview renders at. */
export type EditorDevice = "desktop" | "tablet" | "mobile";

/** What the settings panel shows: one section, the page's own settings, or nothing yet. */
export type EditorSelection = { kind: "section"; id: string } | { kind: "page" } | null;

/** Something that has a customizer: a page, or a case study. */
export interface EditorLink {
  /** Its customizer in the admin. */
  href: string;
  title: string;
  /** Its address on the website. */
  path: string;
}

/** Links under one heading in the editor's page switcher. */
export interface EditorLinkGroup {
  label: string;
  links: EditorLink[];
}

/** What was double-clicked in the preview: a link's address, and the client when it is a case study card. */
export interface OpenTarget {
  path: string;
  client?: string;
}

export interface PageEditorProps {
  pageKey: PageKey;
  initial: PageDocument;
  links: EditorLinkGroup[];
}

export interface EditorHistory<D> {
  document: D;
  /** Applies a change. Changes with the same `mergeKey` in quick succession (typing) become one undo step. */
  change: (update: (document: D) => D, mergeKey?: string) => void;
  /** Replaces the document and clears history (after a reset). */
  replace: (document: D) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

export type SaveState = "idle" | "saving" | "saved" | "error";

/** The document being edited, with everything the editor does to it. */
export interface DocumentEditor<D extends EditableDocument> {
  history: EditorHistory<D>;
  document: D;
  dirty: boolean;
  saveState: SaveState;
  errors: FieldErrors;
  notice: EditorNotice | null;
  notify: (notice: EditorNotice) => void;
  dismissNotice: () => void;
  selection: EditorSelection;
  select: (selection: EditorSelection) => void;
  selected: SectionOf<D> | null;
  selectedIndex: number;
  updateSection: (id: string, update: (section: SectionOf<D>) => SectionOf<D>, mergeKey?: string) => void;
  toggleHidden: (id: string) => void;
  moveSection: (id: string, toIndex: number) => void;
  insertSection: (section: SectionOf<D>, index: number) => void;
  removeSection: (id: string) => void;
  /** Resolves to true once everything is saved, or when there was nothing to save. */
  save: () => Promise<boolean>;
  /** Swaps in the document `run` returns, e.g. a page's default layout. */
  reset: (run: () => Promise<ActionResult<D>>) => void;
  resetting: boolean;
  /** Goes to another admin page, asking first when there are unsaved changes. */
  navigate: (href: string) => void;
  /** Where `navigate` is waiting to go, until it's confirmed. */
  leaveTo: string | null;
  confirmLeave: () => void;
  cancelLeave: () => void;
}

export interface EditorWorkspaceProps<D extends EditableDocument, T extends string> {
  editor: DocumentEditor<D>;
  /** This document's own customizer address, selected in the page switcher. */
  href: string;
  links: EditorLinkGroup[];
  exitHref: string;
  /** Its address on the website, or null when it isn't published. */
  liveHref: string | null;
  previewSrc: string;
  previewTitle: string;
  settingsLabel: string;
  entries: SectionListEntry[];
  addable: SectionOption<T>[];
  onAdd: (type: T) => void;
  starter?: EditorStarter;
  /** A case study card was double-clicked whose client has no case study yet. */
  onOpenMissing?: (client: string) => void;
  /** The settings panel for the current selection, or null for none. */
  children: ReactNode;
}

export interface EditorTopBarProps {
  href: string;
  links: EditorLinkGroup[];
  exitHref: string;
  liveHref: string | null;
  device: EditorDevice;
  onDevice: (device: EditorDevice) => void;
  dirty: boolean;
  saveState: SaveState;
  onSave: () => void;
  history: Pick<EditorHistory<unknown>, "undo" | "redo" | "canUndo" | "canRedo">;
  onNavigate: (href: string) => void;
}

/** A section as the left panel lists it. */
export interface SectionListEntry {
  id: string;
  label: string;
  icon: SectionIcon;
  hidden: boolean;
  /** Keeps its place: it can't be dragged or hidden. */
  locked?: boolean;
}

/** A kind of section "Add section" offers. */
export interface SectionOption<T extends string> {
  type: T;
  label: string;
  description: string;
  icon: SectionIcon;
}

/** A ready-made set of sections, offered while the document has none of them. */
export interface EditorStarter {
  label: string;
  hint: string;
  onUse: () => void;
}

export interface SectionListProps<T extends string> extends AddSectionMenuProps<T> {
  starter?: EditorStarter;
  settingsLabel: string;
  entries: SectionListEntry[];
  selection: EditorSelection;
  invalidIds: ReadonlySet<string>;
  onSelect: (selection: EditorSelection) => void;
  onToggleHidden: (id: string) => void;
  onMove: (id: string, toIndex: number) => void;
}

export interface SectionListItemProps {
  entry: SectionListEntry;
  index: number;
  selected: boolean;
  invalid: boolean;
  dropEdge: "before" | "after" | null;
  onSelect: () => void;
  onToggleHidden: () => void;
  onDragStart: () => void;
  onDragOver: (edge: "before" | "after") => void;
  onDragEnd: () => void;
}

export interface AddSectionMenuProps<T extends string> {
  options: SectionOption<T>[];
  onAdd: (type: T) => void;
}

/** Controls a section doesn't have, such as hiding a case study's hero, are left out by leaving out their handler. */
export interface SectionSettingsProps {
  section: EditorSection;
  definition: { label: string; description: string; fields: FieldMap };
  isFirst?: boolean;
  isLast?: boolean;
  tone?: SectionTone;
  onChange: (key: string, value: unknown) => void;
  onTone?: (tone: SectionTone) => void;
  onToggleHidden?: () => void;
  onMove?: (delta: -1 | 1) => void;
  onRemove?: () => void;
  onRestore?: () => void;
}

export interface SettingSwitchProps {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export interface PageSettingsProps {
  pageKey: PageKey;
  seo: PageSeo;
  onChange: (key: keyof PageSeo, value: unknown) => void;
  onReset: () => void;
  resetting: boolean;
}

export interface PreviewFrameProps {
  src: string;
  title: string;
  document: EditableDocument;
  device: EditorDevice;
  focusId: string | null;
  onSelect: (id: string) => void;
  /** A link was double-clicked in the preview. */
  onOpen: (target: OpenTarget) => void;
}

/** The preview's page: draws the document the editor sends, and outlines and reports its sections. */
export interface PreviewSurfaceProps<D extends EditableDocument> {
  initial: D;
  /** A section's name on its outline. */
  label: (section: SectionOf<D>) => string;
  children: (document: D) => ReactNode;
}

export interface PreviewCanvasProps {
  initial: PageDocument;
  collections: SectionCollections;
}

export interface SectionFrameProps {
  id: string;
  children: ReactNode;
}

export interface PreviewOutlineProps {
  /** The section to outline, or null for none. */
  id: string | null;
  label: string;
  variant: "hover" | "selected";
  /** Changes whenever the page re-renders, so the outline re-measures. */
  version: unknown;
}

export interface PreviewBoundaryProps {
  children: ReactNode;
}

export interface PreviewBoundaryState {
  error: boolean;
  children: ReactNode;
}

export interface EditorPanelProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}

export interface EditorNotice {
  tone: "success" | "error";
  text: string;
}

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedControlProps<T extends string> {
  label: string;
  value: T;
  options: readonly SegmentedOption<T>[];
  onChange: (value: T) => void;
}

export interface EditorToastProps {
  notice: EditorNotice | null;
  onDismiss: () => void;
}

export interface PreviewDocumentProps {
  params: Promise<{ key: string }>;
}
