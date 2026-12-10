import type { Metadata } from "next";
import { siteUrl } from "@/config/site";
import { isUnderPath } from "@/lib/seo-paths";
import type { PageKey } from "@/types/page-builder";
import type { SeoSettings } from "@/types/seo";

/** The address search engines should treat as the real one: the SEO page's canonical URL, else this deployment's. */
export const seoBaseUrl = (seo: Pick<SeoSettings, "canonicalUrl">) => (seo.canonicalUrl || siteUrl).replace(/\/+$/, "");

/** True when robots.txt keeps crawlers away from `path`, so it stays out of the sitemap too. */
export const isHiddenPath = (path: string, seo: Pick<SeoSettings, "robotsIndex" | "robotsDisallow">) =>
  !seo.robotsIndex || seo.robotsDisallow.some((prefix) => isUnderPath(path, prefix));

/** A page's title as browsers and Google show it: the home page's stands alone, the rest go through the template. */
export function renderTitle(key: PageKey, title: string, template: string): string {
  return key === "home" ? title : template.replace("%s", title);
}

/** The public site's base metadata, from the SEO settings. Pages add their own title, description and image. */
export function siteMetadata(seo: SeoSettings): Metadata {
  const image = seo.ogImage ? [{ url: seo.ogImage.src, alt: seo.ogImage.alt }] : undefined;
  return {
    metadataBase: new URL(seoBaseUrl(seo)),
    title: { default: seo.seoTitle, template: seo.titleTemplate },
    description: seo.seoDescription,
    openGraph: { type: "website", siteName: "Wispa Digital", images: image },
    twitter: { card: "summary_large_image", site: seo.twitterHandle ? `@${seo.twitterHandle}` : undefined, images: image },
    robots: seo.robotsIndex ? undefined : { index: false, follow: false },
    verification: seo.googleSiteVerification ? { google: seo.googleSiteVerification } : undefined,
  };
}
