import { ArrowUpRight, Eye, EyeOff, Layers, Paintbrush, Search } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/LinkButton";
import { pageTemplate } from "@/lib/page-builder";
import { plural } from "@/lib/text";
import { buttonClasses } from "@/lib/ui-classes";
import { formatDateTime } from "@/lib/utils";
import type { PageCardProps } from "@/types/admin";
import { PageThumbnail } from "./PageThumbnail";

const fact = "inline-flex items-center gap-1.5 text-xs text-ink-600 [&_svg]:size-3.5 [&_svg]:text-ink-400";

/** One editable page: a miniature of its layout, what it holds, its SEO, the last edit, and the ways in. */
export function PageCard({ pageKey, summary }: PageCardProps) {
  const page = pageTemplate(pageKey);
  const editor = `/admin/pages/${pageKey}`;
  const hidden = summary.sections.filter((section) => section.hidden).length;
  const edited = summary.updatedAt !== null;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-card bg-card shadow-soft ring-1 ring-line transition-[translate,box-shadow] duration-200 ring-inset hover:-translate-y-0.5 hover:shadow-raised">
      <Link href={editor} tabIndex={-1} aria-hidden="true" className="relative block">
        <PageThumbnail path={page.path} sections={summary.sections} />
        <span className="absolute inset-0 grid place-items-center bg-night/55 opacity-0 backdrop-blur-[2px] transition-opacity duration-200 group-hover:opacity-100">
          <span className="inline-flex h-10 items-center gap-2 rounded-full bg-accent-400 px-4 text-sm font-semibold text-on-accent shadow-glow">
            <Paintbrush className="size-4" /> Open in editor
          </span>
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base">{page.title}</h2>
            <p className="mt-0.5 truncate font-mono text-xs text-ink-500">{page.path}</p>
          </div>
          {edited ? (
            <Badge tone="accent" dot>
              Customized
            </Badge>
          ) : (
            <Badge>Default</Badge>
          )}
        </div>
        <p className="mt-3 line-clamp-2 text-[13px] leading-5 text-ink-600">{page.description}</p>

        <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
          <li className={fact}>
            <Layers aria-hidden="true" />
            {plural(summary.sections.length, "section")}
          </li>
          <li className={fact}>
            {hidden ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
            {hidden ? `${hidden} hidden` : "All visible"}
          </li>
          <li className={fact}>
            <Search aria-hidden="true" />
            {summary.customSeo ? "Custom SEO" : "Default SEO"}
            {summary.hasShareImage ? " · share image" : ""}
          </li>
        </ul>

        <div className="mt-auto pt-5">
          <p className="border-t border-line pt-4 text-xs text-ink-500">
            {edited
              ? `Edited ${formatDateTime(summary.updatedAt)}${summary.updatedByName ? ` by ${summary.updatedByName}` : ""}`
              : "Showing the default layout. Nothing changed yet."}
          </p>
          <div className="mt-3 flex gap-2">
            <LinkButton href={editor} size="sm" className="flex-1">
              <Paintbrush aria-hidden="true" /> Customize
            </LinkButton>
            <a href={page.path} target="_blank" rel="noreferrer" className={buttonClasses("secondary", "sm")}>
              View <ArrowUpRight aria-hidden="true" />
              <span className="sr-only">{page.title} page (opens in a new tab)</span>
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
