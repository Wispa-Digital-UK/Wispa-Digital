"use client";

import Image from "@tiptap/extension-image";
import { EditorContent, useEditor, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { RichTextToolbar } from "@/components/admin/rich-text-editor/RichTextToolbar";
import { toRichTextDoc } from "@/lib/rich-text";
import { cn } from "@/lib/utils";
import type { RichTextEditorProps } from "@/types/admin";

/** Tiptap editor storing ProseMirror JSON (rendered server-side on the public site). */
export function RichTextEditor({ value, onChange, label, invalid, minHeight = "md" }: RichTextEditorProps) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: "https",
          protocols: ["http", "https", "mailto", "tel"],
          HTMLAttributes: { rel: "noopener noreferrer", target: null },
        },
      }),
      Image.configure({ HTMLAttributes: { loading: "lazy" } }),
    ],
    content: value as JSONContent,
    editorProps: {
      attributes: {
        class: cn(
          "prose-wispa max-w-none px-4 py-3 focus:outline-none",
          minHeight === "sm" ? "min-h-28" : minHeight === "lg" ? "min-h-96" : "min-h-48",
        ),
        "aria-label": label,
        "aria-multiline": "true",
        role: "textbox",
      },
    },
    onUpdate: ({ editor: instance }) => onChange(toRichTextDoc(instance.getJSON())),
  });

  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border bg-card shadow-xs transition-colors focus-within:border-accent-500 focus-within:ring-3 focus-within:ring-accent-500/15",
        invalid ? "border-danger-600" : "border-ink-200",
      )}
    >
      {editor ? <RichTextToolbar editor={editor} /> : <div className="h-10 border-b border-ink-100 bg-ink-50/60" />}
      <EditorContent editor={editor} />
    </div>
  );
}
