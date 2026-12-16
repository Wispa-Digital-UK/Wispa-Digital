import { Layers, Paintbrush } from "lucide-react";
import Link from "next/link";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/LinkButton";
import { plural } from "@/lib/text";
import type { PageCardProps } from "@/types/admin";
import { PageActionMenu } from "./PageActionMenu";
import { PageThumbnail } from "./PageThumbnail";

/** One editable page as a row: its image, what it holds, its SEO, the last edit, and the ways in. */
export function PageCard({ page }: PageCardProps) {
  const editor = `/admin/pages/${page.key}`;

  return (
    <article className="group/page flex flex-col gap-4 rounded-card bg-card p-3 shadow-soft ring-1 ring-line transition-[box-shadow] duration-200 ring-inset hover:shadow-raised lg:flex-row lg:items-center lg:gap-6 lg:pr-4">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <Link href={editor} tabIndex={-1} aria-hidden="true" className="relative block w-28 shrink-0 overflow-hidden rounded-xl ring-1 ring-line sm:w-36">
          <PageThumbnail image={page.image} />
          <span className="absolute inset-0 grid place-items-center bg-night/55 opacity-0 backdrop-blur-[2px] transition-opacity duration-200 group-hover/page:opacity-100">
            <span className="grid size-9 place-items-center rounded-full bg-accent-400 text-on-accent shadow-glow">
              <Paintbrush className="size-4" />
            </span>
          </span>
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h3 className="truncate text-[15px] font-semibold text-ink-950">{page.title}</h3>
            {page.customized ? (
              <Badge tone="accent" dot>
                Customized
              </Badge>
            ) : (
              <Badge>Default</Badge>
            )}
          </div>
          <p className="mt-0.5 truncate font-mono text-xs text-accent-700">{page.path}</p>
          <p className="mt-1.5 line-clamp-2 text-[13px] leading-5 text-ink-600 sm:line-clamp-1">{page.description}</p>
          <p className="mt-1 truncate text-xs text-ink-500">
            {page.seo} · {page.edited}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-line px-1 pt-3 lg:shrink-0 lg:border-0 lg:p-0">
        <span className="inline-flex items-center gap-1.5 text-[13px] text-ink-600">
          <Layers className="size-4 text-ink-400" aria-hidden="true" />
          {plural(page.sections.length, "section")}
        </span>
        <StatusBadge status={page.hidden ? "hidden" : "live"} label={page.hidden ? `${page.hidden} hidden` : "All visible"} />
        <div className="ml-auto flex items-center gap-2 lg:ml-2">
          <LinkButton href={editor} variant="secondary" className="[&_svg]:text-accent-600">
            <Paintbrush aria-hidden="true" /> Customize
            <span className="sr-only"> {page.title}</span>
          </LinkButton>
          <PageActionMenu title={page.title} editor={editor} path={page.path} />
        </div>
      </div>
    </article>
  );
}
