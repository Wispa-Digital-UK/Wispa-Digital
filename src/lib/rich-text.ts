import type { JSONContent } from "@tiptap/react";
import { slugify } from "@/lib/utils";
import type { RichTextDoc, RichTextHeading, RichTextNode } from "@/types/content";

/** Small builders for writing default rich-text copy in config and seed files. */
export const rt = {
  doc: (...content: RichTextNode[]): RichTextDoc => ({ type: "doc", content }),
  p: (text: string): RichTextNode => ({ type: "paragraph", content: [{ type: "text", text }] }),
  h2: (text: string): RichTextNode => ({ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text }] }),
  h3: (text: string): RichTextNode => ({ type: "heading", attrs: { level: 3 }, content: [{ type: "text", text }] }),
  ul: (items: string[]): RichTextNode => ({
    type: "bulletList",
    content: items.map((text) => ({
      type: "listItem",
      content: [{ type: "paragraph", content: [{ type: "text", text }] }],
    })),
  }),
};

export const emptyDoc = (): RichTextDoc => ({ type: "doc", content: [{ type: "paragraph" }] });

/** Tiptap editor JSON as a stored document. */
export const toRichTextDoc = (json: JSONContent): RichTextDoc => ({ type: "doc", content: (json.content ?? []) as RichTextNode[] });

/** Plain text of a document, for excerpts and reading time. */
export function richTextToPlain(doc: RichTextDoc | null | undefined): string {
  const parts: string[] = [];
  const walk = (nodes: RichTextNode[] | undefined) => {
    for (const node of nodes ?? []) {
      if (node.text) parts.push(node.text);
      walk(node.content);
      if (node.type === "paragraph" || node.type === "heading") parts.push(" ");
    }
  };
  walk(doc?.content);
  return parts.join("").replace(/\s+/g, " ").trim();
}

export function readingMinutes(doc: RichTextDoc | null | undefined): number {
  const words = richTextToPlain(doc).split(" ").filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

/** The text inside one node, e.g. a heading's words without their marks. */
export function richTextNodeText(node: RichTextNode): string {
  return node.text ?? (node.content ?? []).map(richTextNodeText).join("");
}

/** The anchor id for a heading: what "On this page" links to, and what the heading carries. */
export const headingId = (text: string) => slugify(text) || "section";

const isSectionHeading = (node: RichTextNode) => node.type === "heading" && node.attrs?.level !== 3;

/** A document's section headings (h2) in order, for an "On this page" list. */
export function richTextHeadings(doc: RichTextDoc | null | undefined): RichTextHeading[] {
  return (doc?.content ?? []).filter(isSectionHeading).map((node) => {
    const text = richTextNodeText(node).trim();
    return { id: headingId(text), text };
  }).filter((h) => h.text);
}
