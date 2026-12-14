/** A picked or typed image. `mediaId` links back to the Media Library when picked from it. */
export interface ImageRef {
  src: string;
  alt: string;
  width: number | null;
  height: number | null;
  mediaId: string | null;
  /** Tiny WebP as a data URL, shown while the image loads. Only set for opaque library images. */
  blur?: string | null;
}

/** A video field: a library upload (MP4/WebM) or a YouTube link, which plays only after a click. */
export interface VideoRef {
  src: string;
  /** Read out to screen readers and used as the YouTube iframe title. */
  title: string;
  poster: ImageRef | null;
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

/** A section heading (h2) of a document, with the id its anchor links to. */
export interface RichTextHeading {
  id: string;
  text: string;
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
