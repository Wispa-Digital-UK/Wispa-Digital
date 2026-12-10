import type { MetadataRoute } from "next";
import { seoBaseUrl } from "@/lib/seo";
import { getSeoSettings, getSitemapEntries } from "@/services/seo";

/** sitemap.xml: every public page and post robots.txt lets crawlers see, with when each was last edited. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [seo, entries] = await Promise.all([getSeoSettings(), getSitemapEntries()]);
  const base = seoBaseUrl(seo);
  return entries
    .filter((entry) => !entry.hidden)
    .map((entry) => ({
      url: `${base}${entry.path === "/" ? "" : entry.path}`,
      lastModified: entry.lastModified ?? undefined,
      changeFrequency: entry.kind === "post" ? ("yearly" as const) : ("monthly" as const),
      priority: entry.path === "/" ? 1 : entry.kind === "post" ? 0.6 : 0.8,
    }));
}
