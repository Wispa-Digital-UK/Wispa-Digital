import { ArrowUpRight, Clock3, FileStack, Layers, Layers3, Paintbrush } from "lucide-react";
import type { Metadata } from "next";
import { PageList } from "@/components/admin/pages/PageList";
import { PagesHeader } from "@/components/admin/pages/PagesHeader";
import { PageStatCard } from "@/components/admin/pages/PageStatCard";
import { pageThumbnails } from "@/config/page-thumbnails";
import { pageTemplate } from "@/lib/page-builder";
import { requirePermission } from "@/lib/session";
import { buttonClasses } from "@/lib/ui-classes";
import { formatDateTime } from "@/lib/utils";
import { listPageSummaries } from "@/services/page-builder";
import type { PageListItem, PageStatCardProps } from "@/types/admin";
import type { PageSummary } from "@/types/page-builder";

export const metadata: Metadata = { title: "Pages" };

/** A page's summary as the list shows it, with its template's copy and its dates formatted here on the server. */
function toListItem(summary: PageSummary): PageListItem {
  const { title, path, description } = pageTemplate(summary.key);
  return {
    key: summary.key,
    title,
    path,
    description,
    sections: summary.sections,
    image: pageThumbnails[summary.key],
    hidden: summary.sections.filter((section) => section.hidden).length,
    customized: summary.updatedAt !== null,
    seo: `${summary.customSeo ? "Custom SEO" : "Default SEO"}${summary.hasShareImage ? " · share image" : ""}`,
    edited: summary.updatedAt
      ? `Edited ${formatDateTime(summary.updatedAt)}${summary.updatedByName ? ` by ${summary.updatedByName}` : ""}`
      : "Showing the default layout. Nothing changed yet.",
  };
}

/** Every page of the website, each with a miniature of its layout and a way into the visual editor. */
export default async function PagesAdminPage() {
  const actor = await requirePermission("content:write");
  const pages = await listPageSummaries(actor);
  const customized = pages.filter((page) => page.updatedAt);
  const live = pages.reduce((total, page) => total + page.sections.filter((section) => !section.hidden).length, 0);
  const latest = customized.toSorted((a, b) => b.updatedAt!.getTime() - a.updatedAt!.getTime())[0];

  const stats: PageStatCardProps[] = [
    { icon: FileStack, tone: "violet", label: "Pages", value: String(pages.length) },
    { icon: Paintbrush, tone: "rose", label: "Customized", value: `${customized.length} of ${pages.length}` },
    { icon: Layers, tone: "teal", label: "Sections live", value: String(live) },
    {
      icon: Clock3,
      tone: "sun",
      label: "Last edit",
      value: latest ? formatDateTime(latest.updatedAt) : "Not yet",
      note: latest?.updatedByName ? `by ${latest.updatedByName}` : undefined,
    },
  ];

  return (
    <>
      <PagesHeader
        title="Pages"
        icon={Layers3}
        description="Open a page in the editor to change its copy and images, reorder or hide sections, and see every change live before you publish."
        actions={
          <a href="/" target="_blank" rel="noreferrer" className={buttonClasses("secondary")}>
            View website <ArrowUpRight aria-hidden="true" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        }
      >
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Summary">
          {stats.map((stat) => (
            <PageStatCard key={stat.label} {...stat} />
          ))}
        </ul>
      </PagesHeader>

      <PageList pages={pages.map(toListItem)} />
    </>
  );
}
