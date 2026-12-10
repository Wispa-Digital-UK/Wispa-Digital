import type { Metadata } from "next";
import { FilterTabs } from "@/components/admin/FilterTabs";
import { SeoListings } from "@/components/admin/seo/SeoListings";
import { DESCRIPTION_RANGE, TITLE_RANGE } from "@/config/seo";
import { requirePermission } from "@/lib/session";
import { listHref } from "@/lib/url";
import { firstParam } from "@/lib/utils";
import { getSeoSettingsForEdit } from "@/services/seo";
import { listSeoEntries } from "@/services/seo-entries";
import type { SeoEntryKind } from "@/types/seo";

export const metadata: Metadata = { title: "Search listings" };

export default async function SeoListingsPage({ searchParams }: PageProps<"/admin/seo/listings">) {
  const actor = await requirePermission("seo:manage");
  const rawKind = firstParam((await searchParams).kind);
  const kind: SeoEntryKind | undefined = rawKind === "page" || rawKind === "post" ? rawKind : undefined;
  const [seo, entries] = await Promise.all([getSeoSettingsForEdit(actor), listSeoEntries(actor)]);
  const shown = kind ? entries.filter((entry) => entry.kind === kind) : entries;
  const count = (filter?: SeoEntryKind) => (filter ? entries.filter((entry) => entry.kind === filter).length : entries.length);
  const tab = (label: string, filter?: SeoEntryKind) => ({
    label: `${label} (${count(filter)})`,
    href: listHref("/admin/seo/listings", { kind: filter }),
    active: kind === filter,
  });

  return (
    <section aria-label="Search listings" className="overflow-hidden rounded-3xl bg-card shadow-soft ring-1 ring-line motion-safe:animate-rise">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line">
        <FilterTabs label="Filter listings" tabs={[tab("All"), tab("Pages", "page"), tab("Posts", "post")]} className="border-b-0" />
        <p className="px-5 text-xs text-ink-500">
          Titles {TITLE_RANGE.join("–")} characters, descriptions {DESCRIPTION_RANGE.join("–")}. Blank fields fall back to the page&apos;s own title and summary.
        </p>
      </div>
      <SeoListings key={kind ?? "all"} entries={shown} titleTemplate={seo.titleTemplate} />
    </section>
  );
}
