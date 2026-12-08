/** A picked or typed image. `mediaId` links back to the Media Library when picked from it. */
export interface ImageRef {
  src: string;
  alt: string;
  width: number | null;
  height: number | null;
  mediaId: string | null;
}

export interface RichTextMark {
  type: string;
  attrs?: Record<string, unknown>;
}

export interface RichTextNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: RichTextNode[];
  marks?: RichTextMark[];
  text?: string;
}

/** Tiptap / ProseMirror JSON document. */
export interface RichTextDoc {
  type: "doc";
  content?: RichTextNode[];
}

export interface Metric {
  value: string;
  label: string;
}

export interface SocialLink {
  platform: string;
  url: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
