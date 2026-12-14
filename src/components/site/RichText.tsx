import { Fragment, type ReactNode } from "react";
import { variantLoader, variantSrcSet } from "@/lib/media-variants";
import { headingId, richTextNodeText } from "@/lib/rich-text";
import { richTextHref } from "@/lib/url";
import { cn } from "@/lib/utils";
import type { RichTextMark, RichTextNode } from "@/types/content";
import type { RichTextProps } from "@/types/site";

const linkClass = "font-medium text-fg underline decoration-accent decoration-1 underline-offset-4 transition-colors duration-300 hover:text-accent";

function withMark(child: ReactNode, mark: RichTextMark, key: number): ReactNode {
  switch (mark.type) {
    case "bold":
      return <strong key={key} className="font-semibold text-fg">{child}</strong>;
    case "italic":
      return <em key={key}>{child}</em>;
    case "underline":
      return <u key={key} className="underline-offset-4">{child}</u>;
    case "strike":
      return <s key={key}>{child}</s>;
    case "code":
      return <code key={key} className="rounded-md bg-surface-2 px-1.5 py-0.5 font-mono text-[0.88em] text-fg">{child}</code>;
    case "link": {
      const href = richTextHref(mark.attrs?.href);
      if (!href) return child;
      const external = /^https?:/i.test(href);
      return (
        <a key={key} href={href} className={linkClass} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
          {child}
        </a>
      );
    }
    default:
      return child;
  }
}

function renderNode(node: RichTextNode, key: number): ReactNode {
  const children = node.content?.map(renderNode);
  switch (node.type) {
    case "text": {
      const marked = (node.marks ?? []).reduce<ReactNode>((child, mark, i) => withMark(child, mark, i), node.text ?? "");
      return <Fragment key={key}>{marked}</Fragment>;
    }
    case "paragraph":
      return children?.length ? <p key={key}>{children}</p> : null;
    case "heading":
      return node.attrs?.level === 3 ? (
        <h3 key={key} className="mt-6 font-display text-[clamp(21px,1.7vw,25px)] leading-[1.2] font-bold tracking-[-0.02em] text-fg">
          {children}
        </h3>
      ) : (
        <h2
          key={key}
          id={headingId(richTextNodeText(node).trim())}
          className="mt-[1.4em] scroll-mt-[110px] font-display text-[clamp(28px,2.6vw,40px)] leading-[1.1] font-bold tracking-[-0.035em] text-balance text-fg"
        >
          {children}
        </h2>
      );
    case "bulletList":
      return (
        <ul
          key={key}
          className="grid gap-[0.6em] [&>li]:relative [&>li]:pl-6.5 [&>li]:before:absolute [&>li]:before:top-[0.7em] [&>li]:before:left-0.5 [&>li]:before:size-[7px] [&>li]:before:rotate-45 [&>li]:before:rounded-[2px] [&>li]:before:bg-accent"
        >
          {children}
        </ul>
      );
    case "orderedList":
      return (
        <ol key={key} start={Number(node.attrs?.start ?? 1)} className="grid list-decimal gap-2.5 pl-5.5 marker:font-semibold marker:text-accent">
          {children}
        </ol>
      );
    case "listItem":
      return <li key={key} className="pl-1.5 [&>p]:inline">{children}</li>;
    case "blockquote":
      return (
        <blockquote
          key={key}
          className="my-[0.7em] border-l-[3px] border-accent py-1 pl-6.5 font-display text-[clamp(24px,2.2vw,34px)] leading-[1.2] font-bold tracking-[-0.03em] text-balance text-fg"
        >
          {children}
        </blockquote>
      );
    case "codeBlock":
      return (
        <pre key={key} className="overflow-x-auto rounded-2xl bg-surface-2 p-5 font-mono text-[14px] leading-[1.7] text-fg">
          <code>{children}</code>
        </pre>
      );
    case "horizontalRule":
      return <hr key={key} className="my-4 border-line" />;
    case "hardBreak":
      return <br key={key} />;
    case "image": {
      const src = richTextHref(node.attrs?.src);
      if (!src) return null;
      const alt = typeof node.attrs?.alt === "string" ? node.attrs.alt : "";
      // Editor images carry no dimensions, so they can't go through next/image. Library images
      // still get their WebP sizes; the column is at most 800px wide.
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={key}
          src={variantLoader({ src, width: 1024 })}
          srcSet={variantSrcSet(src) ?? undefined}
          sizes="(min-width: 800px) 800px, 100vw"
          alt={alt}
          loading="lazy"
          decoding="async"
          className="my-4 w-full rounded-panel"
        />
      );
    }
    default:
      // An unknown node keeps its text rather than dropping it.
      return <Fragment key={key}>{children}</Fragment>;
  }
}

/** A stored Tiptap document as plain HTML: rendered on the server, so post bodies ship no editor code. */
export function RichText({ doc, className }: RichTextProps) {
  return (
    <div className={cn("grid gap-[1.1em] text-[clamp(17px,1.2vw,19px)] leading-[1.7] text-fg-2", className)}>
      {doc.content?.map(renderNode)}
    </div>
  );
}
