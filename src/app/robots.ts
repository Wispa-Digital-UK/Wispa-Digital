import type { MetadataRoute } from "next";
import { siteUrl } from "@/config/site";
import { getSeoSettings } from "@/services/seo";

/** robots.txt: open to search engines unless the SEO page turns indexing off; private areas always closed. */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const seo = await getSeoSettings();
  return {
    rules: seo.robotsIndex
      ? { userAgent: "*", allow: "/", disallow: ["/admin", "/preview/", "/login", "/api/"] }
      : { userAgent: "*", disallow: "/" },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
