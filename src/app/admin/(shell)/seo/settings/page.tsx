import { EyeOff, ExternalLink, FileCode2, Map as MapIcon, SearchCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { RobotsPreview } from "@/components/admin/seo/RobotsPreview";
import { SearchPreview } from "@/components/admin/seo/SearchPreview";
import { SeoSettingsForm } from "@/components/forms/SeoSettingsForm";
import { isHiddenPath, seoBaseUrl } from "@/lib/seo";
import { requirePermission } from "@/lib/session";
import { getSeoSettingsForEdit, getSitemapEntries } from "@/services/seo";
import { updateSeoSettingsAction } from "./actions";
import { LocalTime } from "@/components/ui/LocalTime";

export const metadata: Metadata = { title: "SEO settings" };

const panel = "overflow-hidden rounded-3xl bg-card shadow-soft ring-1 ring-line";
const panelHeading = "flex items-center gap-2 border-b border-line px-5 py-4 text-sm font-semibold text-ink-950";
const fileLink = "inline-flex h-8 items-center gap-1.5 rounded-full bg-paper px-3 text-xs font-medium text-ink-700 hover:text-ink-950";

export default async function SeoSettingsPage() {
  const actor = await requirePermission("seo:view");
  const [seo, entries] = await Promise.all([getSeoSettingsForEdit(actor), getSitemapEntries()]);
  const baseUrl = seoBaseUrl(seo);
  const listed = entries.filter((entry) => !isHiddenPath(entry.path, seo));
  const hidden = entries.length - listed.length;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="min-w-0 motion-safe:animate-rise">
        <SeoSettingsForm action={updateSeoSettingsAction} initial={seo} />
      </div>

      <aside className="grid content-start gap-6">
        <section aria-labelledby="seo-preview" className={`${panel} motion-safe:animate-rise motion-safe:[animation-delay:60ms]`}>
          <h2 id="seo-preview" className={panelHeading}>
            <SearchCheck className="size-4 text-accent-600" aria-hidden="true" /> Google preview
          </h2>
          <div className="bg-paper/60 p-4">
            <SearchPreview title={seo.seoTitle} description={seo.seoDescription} />
            <p className="mt-2.5 px-1 text-xs text-ink-500">The home page with the saved defaults. Google sometimes rewrites these.</p>
          </div>
        </section>

        <section aria-labelledby="seo-robots" className={`${panel} motion-safe:animate-rise motion-safe:[animation-delay:100ms]`}>
          <h2 id="seo-robots" className={panelHeading}>
            <FileCode2 className="size-4 text-accent-600" aria-hidden="true" /> robots.txt
            <a href="/robots.txt" target="_blank" rel="noreferrer" className="ml-auto text-xs font-normal text-accent-700 hover:underline">
              Open<span className="sr-only"> robots.txt (opens in a new tab)</span>
            </a>
          </h2>
          <RobotsPreview seo={seo} />
          <p className="px-5 py-3 text-xs text-ink-500">The admin, previews, sign-in and API are always closed to crawlers.</p>
        </section>

        <section aria-labelledby="seo-sitemap" className={`${panel} motion-safe:animate-rise motion-safe:[animation-delay:140ms]`}>
          <h2 id="seo-sitemap" className={panelHeading}>
            <MapIcon className="size-4 text-accent-600" aria-hidden="true" /> Sitemap
            <span className="ml-auto text-xs font-normal text-ink-500">
              {listed.length} listed{hidden ? `, ${hidden} hidden` : ""}
            </span>
          </h2>
          <ul className="max-h-80 divide-y divide-line overflow-y-auto text-sm">
            {entries.map((entry) => {
              const off = isHiddenPath(entry.path, seo);
              return (
                <li key={entry.path} className="flex items-center gap-3 px-5 py-2.5">
                  <span className={`min-w-0 flex-1 truncate font-mono text-[12.5px] ${off ? "text-ink-400 line-through" : "text-ink-800"}`} title={entry.title}>
                    {entry.path}
                  </span>
                  {off ? (
                    <span className="inline-flex items-center gap-1 text-xs text-ink-500">
                      <EyeOff className="size-3.5" aria-hidden="true" /> Hidden
                    </span>
                  ) : (
                    <span className="text-xs text-ink-500">{entry.lastModified ? <LocalTime value={entry.lastModified} format="date" /> : "Default"}</span>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-3.5 text-xs text-ink-500">
            <a href="/sitemap.xml" target="_blank" rel="noreferrer" className={fileLink}>
              <FileCode2 className="size-3.5" aria-hidden="true" /> sitemap.xml
              <span className="sr-only">(opens in a new tab)</span>
            </a>
            Pages and live posts, added automatically.
          </p>
        </section>

        <section aria-labelledby="seo-console" className={`${panel} motion-safe:animate-rise motion-safe:[animation-delay:180ms]`}>
          <h2 id="seo-console" className={panelHeading}>
            <span className="grid size-5 place-items-center rounded-md bg-linear-to-br from-sky-400 to-emerald-400 text-[10px] font-bold text-white" aria-hidden="true">
              G
            </span>
            Google Search Console
          </h2>
          <div className="space-y-3 px-5 py-4 text-sm">
            <p className="flex items-center gap-2">
              <span className={`size-2 rounded-full ${seo.googleSiteVerification ? "bg-emerald-500" : "bg-sun-400"}`} aria-hidden="true" />
              <span className="font-medium text-ink-950">{seo.googleSiteVerification ? "Verification tag added" : "Not verified yet"}</span>
            </p>
            <ol className="list-decimal space-y-1 pl-5 text-[13px] text-ink-600 marker:text-ink-400">
              <li>Add {baseUrl} as a URL-prefix property.</li>
              <li>Pick “HTML tag” and paste its content value in the Indexing section.</li>
              <li>Verify, then submit {baseUrl}/sitemap.xml.</li>
            </ol>
            <p className="text-[13px] text-ink-600">
              Search numbers on the{" "}
              <Link href="/admin/seo" className="font-medium text-accent-700 hover:underline">
                Overview
              </Link>{" "}
              are sample data until the Search Console API is connected.
            </p>
            <a
              href="https://search.google.com/search-console"
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-ink-950 px-4 text-xs font-medium text-card shadow-raised hover:bg-ink-800"
            >
              Open Search Console <ExternalLink className="size-3.5" aria-hidden="true" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </div>
        </section>
      </aside>
    </div>
  );
}
