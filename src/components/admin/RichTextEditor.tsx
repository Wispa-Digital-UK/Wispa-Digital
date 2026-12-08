"use client";

import Image from "@tiptap/extension-image";
import { EditorContent, useEditor, useEditorState, type Editor, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Code,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  Strikethrough,
  Undo2,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { useFieldError } from "@/components/admin/AdminForm";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { cn } from "@/lib/utils";
import type { RichTextDoc, RichTextNode } from "@/types/content";

const toDoc = (json: JSONContent): RichTextDoc => ({ type: "doc", content: (json.content ?? []) as RichTextNode[] });

interface RichTextEditorProps {
  value: RichTextDoc;
  onChange: (value: RichTextDoc) => void;
  label: string;
  invalid?: boolean;
  minHeight?: "sm" | "md" | "lg";
}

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
    onUpdate: ({ editor: instance }) => onChange(toDoc(instance.getJSON())),
  });

  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border bg-white shadow-xs transition-colors focus-within:border-accent-500 focus-within:ring-3 focus-within:ring-accent-500/20",
        invalid ? "border-danger-600" : "border-ink-200",
      )}
    >
      {editor ? <Toolbar editor={editor} /> : <div className="h-10 border-b border-ink-100 bg-ink-50/60" />}
      <EditorContent editor={editor} />
    </div>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);

  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      strike: e.isActive("strike"),
      code: e.isActive("code"),
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
      link: e.isActive("link"),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });

  const chain = () => editor.chain().focus();

  const openLink = () => {
    setLinkUrl((editor.getAttributes("link").href as string | undefined) ?? "");
    setLinkOpen(true);
  };

  const applyLink = () => {
    const href = linkUrl.trim();
    if (!href) chain().extendMarkRange("link").unsetLink().run();
    else chain().extendMarkRange("link").setLink({ href }).run();
    setLinkOpen(false);
  };

  return (
    <div className="border-b border-ink-100 bg-ink-50/60">
      <div role="toolbar" aria-label="Formatting" className="flex flex-wrap items-center gap-0.5 px-1.5 py-1">
        <Tool label="Heading 2" active={state.h2} onClick={() => chain().toggleHeading({ level: 2 }).run()}>
          <Heading2 />
        </Tool>
        <Tool label="Heading 3" active={state.h3} onClick={() => chain().toggleHeading({ level: 3 }).run()}>
          <Heading3 />
        </Tool>
        <Divider />
        <Tool label="Bold" active={state.bold} onClick={() => chain().toggleBold().run()}>
          <Bold />
        </Tool>
        <Tool label="Italic" active={state.italic} onClick={() => chain().toggleItalic().run()}>
          <Italic />
        </Tool>
        <Tool label="Strikethrough" active={state.strike} onClick={() => chain().toggleStrike().run()}>
          <Strikethrough />
        </Tool>
        <Tool label="Inline code" active={state.code} onClick={() => chain().toggleCode().run()}>
          <Code />
        </Tool>
        <Tool label="Link" active={state.link} onClick={openLink}>
          <Link2 />
        </Tool>
        <Divider />
        <Tool label="Bullet list" active={state.bullet} onClick={() => chain().toggleBulletList().run()}>
          <List />
        </Tool>
        <Tool label="Numbered list" active={state.ordered} onClick={() => chain().toggleOrderedList().run()}>
          <ListOrdered />
        </Tool>
        <Tool label="Quote" active={state.quote} onClick={() => chain().toggleBlockquote().run()}>
          <Quote />
        </Tool>
        <Tool label="Divider" onClick={() => chain().setHorizontalRule().run()}>
          <Minus />
        </Tool>
        <Tool label="Insert image" onClick={() => setPickerOpen(true)}>
          <ImagePlus />
        </Tool>
        <Divider />
        <Tool label="Undo" disabled={!state.canUndo} onClick={() => chain().undo().run()}>
          <Undo2 />
        </Tool>
        <Tool label="Redo" disabled={!state.canRedo} onClick={() => chain().redo().run()}>
          <Redo2 />
        </Tool>
      </div>

      {linkOpen ? (
        <div className="flex items-center gap-2 border-t border-ink-100 px-2 py-1.5">
          <Input
            autoFocus
            value={linkUrl}
            aria-label="Link URL"
            placeholder="https://… or /contact (leave empty to remove)"
            onChange={(event) => setLinkUrl(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                applyLink();
              }
              if (event.key === "Escape") setLinkOpen(false);
            }}
            className="h-8 text-[13px]"
          />
          <Button size="sm" onClick={applyLink}>
            Apply
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setLinkOpen(false)}>
            Cancel
          </Button>
        </div>
      ) : null}

      <MediaPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={([item]) => {
          if (item) chain().setImage({ src: item.url, alt: item.alt }).run();
        }}
      />
    </div>
  );
}

function Tool({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={cn(
        "grid size-8 place-items-center rounded-md text-ink-600 transition-colors hover:bg-white hover:text-ink-950 disabled:opacity-30 [&_svg]:size-4",
        active && "bg-white text-accent-700 shadow-xs",
      )}
    >
      {children}
    </button>
  );
}

const Divider = () => <span aria-hidden="true" className="mx-1 h-5 w-px bg-ink-200" />;

/** Form-bound rich text field: posts the document as JSON. */
export function RichTextField({
  name,
  label,
  hint,
  defaultValue,
  minHeight,
  className,
}: {
  name: string;
  label: string;
  hint?: string;
  defaultValue: RichTextDoc;
  minHeight?: "sm" | "md" | "lg";
  className?: string;
}) {
  const [value, setValue] = useState(defaultValue);
  const error = useFieldError(name);
  return (
    <div className={cn("space-y-1.5", className)}>
      <p className="text-[13px] font-medium text-ink-800">{label}</p>
      <RichTextEditor value={value} onChange={setValue} label={label} invalid={Boolean(error)} minHeight={minHeight} />
      {error ? (
        <p className="text-[13px] text-danger-600" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[13px] text-ink-500">{hint}</p>
      ) : null}
      <input type="hidden" name={name} value={JSON.stringify(value)} />
    </div>
  );
}
