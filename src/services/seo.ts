import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { siteDefaults } from "@/config/site";
import { postPath } from "@/lib/blog";
import { caseStudyPath, jobPath, servicePath } from "@/lib/content-paths";
import { query, queryOne, transaction } from "@/lib/db";
import { pageKeys, pageTemplate } from "@/lib/page-builder";
import { assertCan } from "@/lib/permissions";
import { cacheTags } from "@/lib/revalidate";
import { isHiddenPath } from "@/lib/seo";
import { PAGE_CONTENT_TABLE, SITE_SETTINGS_TABLE, toSiteSettings } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import { listPublishedPosts } from "@/services/blog-posts";
import { listOpenJobs } from "@/services/careers";
import { listPublishedCaseStudies } from "@/services/case-studies";
import { listPublishedServices } from "@/services/service-catalog";
import { jsonb } from "@/services/shared";
import type { AdminActor } from "@/types/auth";
import type { SiteSettings, SiteSettingsRow } from "@/types/models/system";
import type { PageRows, SeoSettings, SitemapEntry, SitemapPage } from "@/types/seo";
import type { SeoSettingsInput } from "@/types/validations";

const pickSeo = (settings: SiteSettings): SeoSettings => ({
  seoTitle: settings.seoTitle,
  seoDescription: settings.seoDescription,
  ogImage: settings.ogImage,
  titleTemplate: settings.titleTemplate,
  robotsIndex: settings.robotsIndex,
  twitterHandle: settings.twitterHandle,
  googleSiteVerification: settings.googleSiteVerification,
  canonicalUrl: settings.canonicalUrl,
  robotsBlockAi: settings.robotsBlockAi,
  robotsDisallow: settings.robotsDisallow,
});

export async function readSeo(): Promise<SeoSettings> {
  const row = await queryOne<SiteSettingsRow>(`select * from ${SITE_SETTINGS_TABLE} where id = 1`);
  return pickSeo(toSiteSettings(row, siteDefaults));
}

/**
 * Public, cached until SEO is saved: feeds every page's metadata and robots.txt. If the database
 * can't be reached the defaults are served, so the site never goes down with it.
 */
export async function getSeoSettings(): Promise<SeoSettings> {
  "use cache";
  cacheTag(cacheTags.settings);
  try {
    const seo = await readSeo();
    cacheLife("max");
    return seo;
  } catch (error) {
    console.error("[seo] could not load settings, serving defaults", error);
    cacheLife("default");
    return pickSeo(siteDefaults);
  }
}

export async function getSeoSettingsForEdit(actor: AdminActor): Promise<SeoSettings> {
  assertCan(actor, "seo:manage");
  return readSeo();
}

export async function updateSeoSettings(actor: AdminActor, input: SeoSettingsInput): Promise<void> {
  assertCan(actor, "seo:manage");
  await transaction(async (client) => {
    await client.query(
      `insert into ${SITE_SETTINGS_TABLE} (
         id, seo_title, seo_description, og_image, title_template, robots_index, twitter_handle, google_site_verification,
         canonical_url, robots_block_ai, robots_disallow, updated_by
       ) values (1, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       on conflict (id) do update set
         seo_title = excluded.seo_title, seo_description = excluded.seo_description, og_image = excluded.og_image,
         title_template = excluded.title_template, robots_index = excluded.robots_index,
         twitter_handle = excluded.twitter_handle, google_site_verification = excluded.google_site_verification,
         canonical_url = excluded.canonical_url, robots_block_ai = excluded.robots_block_ai,
         robots_disallow = excluded.robots_disallow, updated_by = excluded.updated_by`,
      [
        input.seoTitle,
        input.seoDescription,
        jsonb(input.ogImage),
        input.titleTemplate,
        input.robotsIndex,
        input.twitterHandle || null,
        input.googleSiteVerification || null,
        input.canonicalUrl,
        input.robotsBlockAi,
        input.robotsDisallow,
        actor.userId,
      ],
    );
    await logActivity(client, actor, { action: "update", entityType: "seo_settings", entityId: "1", summary: "Updated SEO settings" });
  });
}

// --- Sitemap ---------------------------------------------------------------------

export async function readPageRows(): Promise<PageRows> {
  const rows = await query<{ page_key: string; content: unknown; updated_at: Date }>(
    `select page_key, content, updated_at from ${PAGE_CONTENT_TABLE}`,
  );
  return new Map(rows.map((row) => [row.page_key, row]));
}

/** Public, cached: every page for sitemap.xml, with when it was last saved. */
export async function getSitemapPages(): Promise<SitemapPage[]> {
  "use cache";
  cacheTag(...pageKeys.map((key) => cacheTags.page(key)));
  const rows = await readPageRows().catch((error) => {
    console.error("[seo] could not load page dates for the sitemap", error);
    return new Map<string, { updated_at: Date }>();
  });
  return [
    ...pageKeys.map((key) => ({
      path: pageTemplate(key).path,
      title: pageTemplate(key).title,
      lastModified: rows.get(key)?.updated_at ?? null,
    })),
    { path: "/careers/apply", title: "Apply", lastModified: null },
  ];
}

/** Public, cached: every page and published post, each marked hidden when robots.txt keeps crawlers out. */
export async function getSitemapEntries(): Promise<SitemapEntry[]> {
  "use cache";
  cacheTag(cacheTags.settings, cacheTags.posts, cacheTags.caseStudies, cacheTags.services, cacheTags.jobs);
  const [seo, pages, posts, caseStudies, services, jobs] = await Promise.all([
    getSeoSettings(),
    getSitemapPages(),
    listPublishedPosts(),
    listPublishedCaseStudies(),
    listPublishedServices(),
    listOpenJobs(),
  ]);
  return [
    ...pages.map((page) => ({ ...page, kind: "page" as const })),
    ...services.map((service) => ({ path: servicePath(service.slug), title: service.title, lastModified: service.updatedAt, kind: "page" as const })),
    ...caseStudies.map((item) => ({ path: caseStudyPath(item.slug), title: item.title, lastModified: item.updatedAt, kind: "page" as const })),
    ...posts.map((post) => ({ path: postPath(post.slug), title: post.title, lastModified: post.updatedAt, kind: "post" as const })),
    ...jobs.map((job) => ({ path: jobPath(job.slug), title: job.title, lastModified: job.updatedAt, kind: "page" as const })),
  ].map((entry) => ({ ...entry, hidden: isHiddenPath(entry.path, seo) }));
}
