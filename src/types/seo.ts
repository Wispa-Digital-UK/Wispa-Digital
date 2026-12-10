import type { ImageRef } from "@/types/content";

/** The site-wide SEO settings, as the SEO page edits them. */
export interface SeoSettings {
  seoTitle: string;
  seoDescription: string;
  ogImage: ImageRef | null;
  titleTemplate: string;
  robotsIndex: boolean;
  twitterHandle: string;
  googleSiteVerification: string;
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
