import { ArrowUpRight, Clock3, FileStack, Layers, Paintbrush } from "lucide-react";
import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { PageCard } from "@/components/admin/pages/PageCard";
import { requirePermission } from "@/lib/session";
import { buttonClasses } from "@/lib/ui-classes";
import { formatDateTime } from "@/lib/utils";
import { listPageSummaries } from "@/services/page-builder";

export const metadata: Metadata = { title: "Pages" };

const tile = "flex items-center gap-3.5 rounded-card bg-card p-4 shadow-soft ring-1 ring-line ring-inset";
const tileIcon = "grid size-10 shrink-0 place-items-center rounded-xl bg-accent-50 text-accent-700 [&_svg]:size-5";

/** Every page of the website, each with a miniature of its layout and a way into the visual editor. */
export default async function PagesAdminPage() {
  const actor = await requirePermission("content:write");
  const pages = await listPageSummaries(actor);
  const customized = pages.filter((page) => page.updatedAt);
  const live = pages.reduce((total, page) => total + page.sections.filter((section) => !section.hidden).length, 0);
  const latest = customized.toSorted((a, b) => b.updatedAt!.getTime() - a.updatedAt!.getTime())[0];

  const tiles = [
    { icon: FileStack, label: "Pages", value: String(pages.length) },
    { icon: Paintbrush, label: "Customized", value: `${customized.length} of ${pages.length}` },
    { icon: Layers, label: "Sections live", value: String(live) },
    {
      icon: Clock3,
      label: "Last edit",
      value: latest ? formatDateTime(latest.updatedAt) : "Not yet",
      note: latest?.updatedByName ? `by ${latest.updatedByName}` : undefined,
    },
  ];

  return (
    <>
      <AdminPageHeader
        title="Pages"
        description="Open a page in the editor to change its copy and images, reorder or hide sections, and see every change live before you publish."
        actions={
          <a href="/" target="_blank" rel="noreferrer" className={buttonClasses("secondary")}>
            View website <ArrowUpRight aria-hidden="true" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        }
      />

      <ul className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Summary">
        {tiles.map(({ icon: Icon, label, value, note }) => (
          <li key={label} className={tile}>
            <span className={tileIcon} aria-hidden="true">
              <Icon strokeWidth={1.75} />
            </span>
            <span className="min-w-0">
              <span className="block text-xs text-ink-500">{label}</span>
              <span className="block truncate font-display text-lg font-semibold text-ink-950">{value}</span>
              {note ? <span className="block truncate text-xs text-ink-500">{note}</span> : null}
            </span>
          </li>
        ))}
      </ul>

      <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {pages.map((page) => (
          <li key={page.key}>
            <PageCard pageKey={page.key} summary={page} />
          </li>
        ))}
      </ul>
    </>
  );
}
