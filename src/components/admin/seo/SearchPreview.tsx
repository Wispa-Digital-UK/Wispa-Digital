import { siteUrl } from "@/config/site";
import type { SearchPreviewProps } from "@/types/admin";

/** Roughly how a page shows up in Google: site name, breadcrumb, title and description, cut where Google cuts them. */
export function SearchPreview({ title, description, path = "/" }: SearchPreviewProps) {
  const host = new URL(siteUrl).host;
  const crumbs = path.split("/").filter(Boolean);
  return (
    <div className="rounded-2xl border border-line bg-card p-4">
      <div className="flex items-center gap-2.5">
        <span className="grid size-7 place-items-center rounded-full bg-linear-to-br from-accent-400 to-accent-600 text-[11px] font-bold text-on-accent" aria-hidden="true">
          W
        </span>
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-[13px] text-ink-900">Wispa Digital</span>
          <span className="block truncate text-xs text-ink-500">
            https://{host}
            {crumbs.map((crumb) => ` › ${crumb}`).join("")}
          </span>
        </span>
      </div>
      <p className="mt-2.5 line-clamp-1 text-lg leading-snug text-[#1a0dab] dark:text-[#8ab4f8]">{title}</p>
      <p className="mt-1 line-clamp-2 text-[13px] leading-5 text-ink-600">{description}</p>
    </div>
  );
}
