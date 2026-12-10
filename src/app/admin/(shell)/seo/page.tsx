import { ExternalLink, FileCode2, Map as MapIcon, SearchCheck } from "lucide-react";
import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { SearchPreview } from "@/components/admin/seo/SearchPreview";
import { SeoCheckList } from "@/components/admin/seo/SeoCheckList";
import { SeoScoreRing } from "@/components/admin/seo/SeoScoreRing";
import { SeoSettingsForm } from "@/components/forms/SeoSettingsForm";
import { siteUrl } from "@/config/site";
import { seoBand } from "@/lib/seo-score";
import { requirePermission } from "@/lib/session";
import { formatDate } from "@/lib/utils";
import { getSeoAudit, getSeoSettingsForEdit, getSitemapPages } from "@/services/seo";
import { updateSeoSettingsAction } from "./actions";

export const metadata: Metadata = { title: "SEO" };

const panel = "overflow-hidden rounded-3xl bg-card shadow-soft ring-1 ring-line";
const panelHeading = "flex items-center gap-2 border-b border-line px-5 py-4 text-sm font-semibold text-ink-950";

export default async function SeoPage() {
  const actor = await requirePermission("seo:manage");
  const [seo, audit, pages] = await Promise.all([getSeoSettingsForEdit(actor), getSeoAudit(actor), getSitemapPages()]);
  const band = seoBand(audit.score);

  return (
    <>
      <AdminPageHeader title="SEO" description="How the site shows up in Google and when it's shared: defaults, indexing, the sitemap and a live health check." />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="grid min-w-0 content-start gap-6">
          <section aria-labelledby="seo-health" className={`${panel} motion-safe:animate-rise`}>
            <div className="bg-hero relative flex flex-wrap items-center gap-6 overflow-hidden px-6 py-6 text-white">
              <div className="rounded-full bg-card p-1.5 shadow-lift">
                <SeoScoreRing score={audit.score} size={104} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold tracking-[0.12em] text-white/60 uppercase">SEO health</p>
                <h2 id="seo-health" className="mt-1 text-2xl text-white">
                  {band.label}
                </h2>
                <p className="mt-1 max-w-md text-sm text-white/70">
                  {audit.counts.critical
                    ? `${audit.counts.critical} critical ${audit.counts.critical === 1 ? "issue" : "issues"} to fix first.`
                    : audit.counts.warning
                      ? `No critical issues. ${audit.counts.warning} ${audit.counts.warning === 1 ? "thing" : "things"} to improve.`
                      : "Every check passes."}{" "}
                  Rechecked each time this page opens.
                </p>
              </div>
              <dl className="flex gap-2">
                {(
                  [
                    ["Critical", audit.counts.critical, "bg-danger-500"],
                    ["Improve", audit.counts.warning, "bg-sun-400"],
                    ["Passed", audit.counts.pass, "bg-emerald-400"],
                  ] as const
                ).map(([label, value, dot]) => (
                  <div key={label} className="min-w-20 rounded-2xl bg-white/10 px-3.5 py-2.5 ring-1 ring-white/15 ring-inset">
                    <dt className="flex items-center gap-1.5 text-[11px] text-white/70">
                      <span className={`size-1.5 rounded-full ${dot}`} aria-hidden="true" />
                      {label}
                    </dt>
                    <dd className="mt-0.5 text-xl font-semibold tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <SeoCheckList checks={audit.checks} />
          </section>

          <div className="motion-safe:animate-rise motion-safe:[animation-delay:80ms]">
            <SeoSettingsForm action={updateSeoSettingsAction} initial={seo} />
          </div>
        </div>

        <aside className="grid content-start gap-6 lg:sticky lg:top-24 lg:self-start">
          <section aria-labelledby="seo-preview" className={`${panel} motion-safe:animate-rise motion-safe:[animation-delay:60ms]`}>
            <h2 id="seo-preview" className={panelHeading}>
              <SearchCheck className="size-4 text-accent-600" aria-hidden="true" /> Google preview
            </h2>
            <div className="bg-paper/60 p-4">
              <SearchPreview title={seo.seoTitle} description={seo.seoDescription} />
              <p className="mt-2.5 px-1 text-xs text-ink-500">The home page, as it may look in results. Google sometimes rewrites these.</p>
            </div>
          </section>

          <section aria-labelledby="seo-sitemap" className={`${panel} motion-safe:animate-rise motion-safe:[animation-delay:120ms]`}>
            <h2 id="seo-sitemap" className={panelHeading}>
              <MapIcon className="size-4 text-accent-600" aria-hidden="true" /> Sitemap
              <span className="ml-auto text-xs font-normal text-ink-500">{pages.length} pages</span>
            </h2>
            <ul className="divide-y divide-line text-sm">
              {pages.map((page) => (
                <li key={page.path} className="flex items-center gap-3 px-5 py-2.5">
                  <span className="min-w-0 flex-1 truncate font-mono text-[12.5px] text-ink-800">{page.path}</span>
                  <span className="text-xs text-ink-500">{page.lastModified ? formatDate(page.lastModified) : "Default"}</span>
                </li>
              ))}
            </ul>
            <div className="flex gap-2 border-t border-line px-5 py-3.5">
              <a href="/sitemap.xml" target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-full bg-paper px-3 text-xs font-medium text-ink-700 hover:text-ink-950">
                <FileCode2 className="size-3.5" aria-hidden="true" /> sitemap.xml
                <span className="sr-only">(opens in a new tab)</span>
              </a>
              <a href="/robots.txt" target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-full bg-paper px-3 text-xs font-medium text-ink-700 hover:text-ink-950">
                <FileCode2 className="size-3.5" aria-hidden="true" /> robots.txt
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </div>
            <p className="border-t border-line px-5 py-3 text-xs text-ink-500">Built automatically from your pages. Submit {siteUrl}/sitemap.xml once in Search Console.</p>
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
                <li>Add the site as a URL-prefix property.</li>
                <li>Pick “HTML tag” and paste its content value in the Indexing section.</li>
                <li>Verify, then submit the sitemap.</li>
              </ol>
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
    </>
  );
}
