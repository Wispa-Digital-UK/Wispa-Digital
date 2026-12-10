import type { ReactNode } from "react";
import type { PageDocument, PageKey, PageSeo, SectionCollections, SectionInstance, SectionType } from "@/types/page-builder";

/** Width the preview renders at. */
export type EditorDevice = "desktop" | "tablet" | "mobile";

/** What the settings panel shows: one section, the page's own settings, or nothing yet. */
export type EditorSelection = { kind: "section"; id: string } | { kind: "page" } | null;

export interface EditorPageLink {
  key: PageKey;
  title: string;
  path: string;
}

export interface PageEditorProps {
  pageKey: PageKey;
  initial: PageDocument;
  pages: EditorPageLink[];
}

export interface EditorHistory {
  document: PageDocument;
  /** Applies a change. Changes with the same `mergeKey` in quick succession (typing) become one undo step. */
  change: (update: (document: PageDocument) => PageDocument, mergeKey?: string) => void;
  /** Replaces the document and clears history (after a reset). */
  replace: (document: PageDocument) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

export type SaveState = "idle" | "saving" | "saved" | "error";

export interface EditorTopBarProps {
  pageKey: PageKey;
  pages: EditorPageLink[];
  device: EditorDevice;
  onDevice: (device: EditorDevice) => void;
  dirty: boolean;
  saveState: SaveState;
  onSave: () => void;
  history: Pick<EditorHistory, "undo" | "redo" | "canUndo" | "canRedo">;
  onNavigate: (href: string) => void;
}

export interface SectionListProps {
  pageKey: PageKey;
  sections: SectionInstance[];
  selection: EditorSelection;
  invalidIds: ReadonlySet<string>;
  onSelect: (selection: EditorSelection) => void;
  onToggleHidden: (id: string) => void;
  onMove: (id: string, toIndex: number) => void;
  onAdd: (type: SectionType) => void;
}

export interface SectionListItemProps {
  section: SectionInstance;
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

export interface AddSectionMenuProps {
  types: SectionType[];
  onAdd: (type: SectionType) => void;
}

export interface SectionSettingsProps {
  section: SectionInstance;
  index: number;
  count: number;
  onChange: (key: string, value: unknown) => void;
  onTone: (tone: SectionInstance["tone"]) => void;
  onToggleHidden: () => void;
  onMove: (toIndex: number) => void;
  onRemove: () => void;
  onRestore: () => void;
}

export interface PageSettingsProps {
  pageKey: PageKey;
  seo: PageSeo;
  onChange: (key: keyof PageSeo, value: unknown) => void;
  onReset: () => void;
  resetting: boolean;
}

export interface PreviewFrameProps {
  pageKey: PageKey;
  document: PageDocument;
  device: EditorDevice;
  focusId: string | null;
  onSelect: (id: string) => void;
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
