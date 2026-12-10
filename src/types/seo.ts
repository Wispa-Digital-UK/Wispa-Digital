import type { ImageRef } from "@/types/content";
import type { PageKey } from "@/types/page-builder";

/** The site-wide SEO settings, as the SEO page edits them. */
export interface SeoSettings {
  seoTitle: string;
  seoDescription: string;
  ogImage: ImageRef | null;
  titleTemplate: string;
  robotsIndex: boolean;
  twitterHandle: string;
  googleSiteVerification: string;
  canonicalUrl: string;
  /** Turns away crawlers that collect pages to train AI models (search engines are unaffected). */
  robotsBlockAi: boolean;
  /** Extra paths kept out of robots.txt crawling and the sitemap. */
  robotsDisallow: string[];
}

export type SeoSeverity = "critical" | "warning" | "pass";

/** One finding of the SEO check: what was looked at, how it went, and where to fix it. */
export interface SeoCheck {
  id: string;
  /** The page or area, e.g. "About" or "Site-wide". */
  scope: string;
  label: string;
  detail: string;
  severity: SeoSeverity;
  href: string;
}

export interface SeoAudit {
  /** 0–100: passed checks, with critical ones weighing twice. */
  score: number;
  checks: SeoCheck[];
  counts: Record<SeoSeverity, number>;
}

/** A public URL in the sitemap. */
export interface SitemapPage {
  path: string;
  title: string;
  lastModified: Date | null;
}

/** A URL the site publishes, with whether robots.txt keeps crawlers away from it. */
export interface SitemapEntry extends SitemapPage {
  kind: SeoEntryKind;
  hidden: boolean;
}

/** The site identity structured data falls back to. */
export interface JsonLdSite {
  name: string;
  url: string;
}

export type SeoEntryKind = "page" | "post";

/** One row of the bulk SEO editor: a page or post with the meta it stores and what shows when that is blank. */
export interface SeoEntry {
  kind: SeoEntryKind;
  /** Page key or post id. */
  id: string;
  label: string;
  path: string;
  metaTitle: string;
  metaDescription: string;
  fallbackTitle: string;
  fallbackDescription: string;
  /** Posts only: pages have fixed addresses. */
  slug: string | null;
  /** The title template applies to every page but the home page. */
  usesTemplate: boolean;
  editHref: string;
  draft: boolean;
}

/** Search Console numbers for the widget; `demo` until a property is connected. */
export interface SearchConsoleSummary {
  demo: boolean;
  days: string[];
  clicks: number[];
  impressions: number[];
  totals: { clicks: number; impressions: number; ctr: number; position: number };
  topQueries: Array<{ query: string; clicks: number; impressions: number; position: number }>;
}

/** The redirect lookup's answer to the proxy. */
export interface RedirectLookup {
  destination: string | null;
  statusCode?: 307 | 308;
}

/** What a bulk-editor save changed, so the action can refresh the right pages. */
export type SeoEntryResult =
  | { kind: "page"; key: PageKey; moved: false }
  | { kind: "post"; slugs: [previous: string, current: string]; moved: boolean };

/** missing → red, short or long → amber, good → green. */
export type LengthStatus = "missing" | "short" | "long" | "good";

/** Stored page documents by page key, with when each was saved. */
export type PageRows = Map<string, { content: unknown; updated_at: Date }>;
