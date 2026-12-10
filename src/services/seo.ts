import "server-only";
import { cacheTag } from "next/cache";
import { siteDefaults } from "@/config/site";
import { query, queryOne, transaction } from "@/lib/db";
import { pageKeys, pageTemplate, resolveDocument } from "@/lib/page-builder";
import { assertCan } from "@/lib/permissions";
import { cacheTags } from "@/lib/revalidate";
import { renderTitle } from "@/lib/seo";
import { MEDIA_TABLE, PAGE_CONTENT_TABLE, SITE_SETTINGS_TABLE, toSiteSettings } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import { jsonb } from "@/services/shared";
import type { AdminActor } from "@/types/auth";
import type { SiteSettings, SiteSettingsRow } from "@/types/models/system";
import type { PageKey } from "@/types/page-builder";
import type { SeoAudit, SeoCheck, SeoSettings, SitemapPage } from "@/types/seo";
import type { SeoSettingsInput } from "@/types/validations";

const pickSeo = (settings: SiteSettings): SeoSettings => ({
  seoTitle: settings.seoTitle,
  seoDescription: settings.seoDescription,
  ogImage: settings.ogImage,
  titleTemplate: settings.titleTemplate,
  robotsIndex: settings.robotsIndex,
  twitterHandle: settings.twitterHandle,
  googleSiteVerification: settings.googleSiteVerification,
});

async function readSeo(): Promise<SeoSettings> {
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
    return await readSeo();
  } catch (error) {
    console.error("[seo] could not load settings, serving defaults", error);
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
         id, seo_title, seo_description, og_image, title_template, robots_index, twitter_handle, google_site_verification, updated_by
       ) values (1, $1, $2, $3, $4, $5, $6, $7, $8)
       on conflict (id) do update set
         seo_title = excluded.seo_title, seo_description = excluded.seo_description, og_image = excluded.og_image,
         title_template = excluded.title_template, robots_index = excluded.robots_index,
         twitter_handle = excluded.twitter_handle, google_site_verification = excluded.google_site_verification,
         updated_by = excluded.updated_by`,
      [
        input.seoTitle,
        input.seoDescription,
        jsonb(input.ogImage),
        input.titleTemplate,
        input.robotsIndex,
        input.twitterHandle || null,
        input.googleSiteVerification || null,
        actor.userId,
      ],
    );
    await logActivity(client, actor, { action: "update", entityType: "seo_settings", entityId: "1", summary: "Updated SEO settings" });
  });
}

// --- Sitemap ---------------------------------------------------------------------

async function readPageRows(): Promise<Map<string, { content: unknown; updated_at: Date }>> {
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
    { path: "/blog", title: "Blog", lastModified: null },
  ];
}

// --- SEO check -------------------------------------------------------------------

const TITLE_MAX = 60;
const TITLE_MIN = 15;
const DESCRIPTION_MIN = 70;
const DESCRIPTION_MAX = 160;

/** Weights: blocking search engines outweighs every polish item. */
const weight = (check: SeoCheck) => (check.id === "robots" ? 4 : check.severity === "critical" ? 2 : 1);

function lengthCheck(
  base: Omit<SeoCheck, "severity" | "detail">,
  value: string,
  [min, max]: [number, number],
  noun: string,
): SeoCheck {
  const length = value.trim().length;
  if (!length) return { ...base, severity: "critical", detail: `No ${noun}.` };
  if (length > max) return { ...base, severity: "warning", detail: `${length} characters. Google shows about ${max}; the rest is cut off.` };
  if (length < min) return { ...base, severity: "warning", detail: `${length} characters. Aim for ${min}–${max} so it says enough.` };
  return { ...base, severity: "pass", detail: `${length} characters.` };
}

/** Checks site-wide SEO, every page's title, description and share image, and image alt text. */
export async function getSeoAudit(actor: AdminActor): Promise<SeoAudit> {
  assertCan(actor, "seo:manage");
  const [seo, rows, media] = await Promise.all([
    readSeo(),
    readPageRows(),
    queryOne<{ images: number; missing: number }>(
      `select count(*)::int as images, count(*) filter (where btrim(alt) = '')::int as missing
       from ${MEDIA_TABLE} where mime_type like 'image/%'`,
    ),
  ]);

  const checks: SeoCheck[] = [];
  const site = { scope: "Site-wide", href: "/admin/seo" };

  checks.push(
    seo.robotsIndex
      ? { ...site, id: "robots", label: "Search engines can index the site", detail: "robots.txt allows crawling.", severity: "pass" }
      : { ...site, id: "robots", label: "Search engines are blocked", detail: "Turn on “Allow search engines” before launch.", severity: "critical" },
    lengthCheck({ ...site, id: "default-title", label: "Default meta title" }, seo.seoTitle, [TITLE_MIN, TITLE_MAX], "default title"),
    lengthCheck({ ...site, id: "default-description", label: "Default meta description" }, seo.seoDescription, [DESCRIPTION_MIN, DESCRIPTION_MAX], "default description"),
    seo.ogImage
      ? { ...site, id: "og-image", label: "Default share image", detail: "Links shared on social show an image.", severity: "pass" }
      : { ...site, id: "og-image", label: "Default share image", detail: "No image: shared links show a blank card.", severity: "warning" },
    seo.googleSiteVerification
      ? { ...site, id: "search-console", label: "Google Search Console", detail: "Verification tag is on every page.", severity: "pass" }
      : { ...site, id: "search-console", label: "Google Search Console", detail: "Add the verification code to see search data.", severity: "warning" },
  );

  const titles = new Map<string, PageKey[]>();
  for (const key of pageKeys) {
    const template = pageTemplate(key);
    const { seo: pageSeo } = resolveDocument(key, rows.get(key)?.content);
    const page = { scope: template.title, href: `/admin/pages/${key}` };
    const title = renderTitle(key, pageSeo.metaTitle || template.seo.metaTitle, seo.titleTemplate);
    titles.set(title, [...(titles.get(title) ?? []), key]);
    checks.push(
      lengthCheck({ ...page, id: `${key}-title`, label: "Meta title" }, title, [TITLE_MIN, TITLE_MAX], "title"),
      lengthCheck(
        { ...page, id: `${key}-description`, label: "Meta description" },
        pageSeo.metaDescription || template.seo.metaDescription,
        [DESCRIPTION_MIN, DESCRIPTION_MAX],
        "description",
      ),
    );
    if (!pageSeo.ogImage && !seo.ogImage) {
      checks.push({ ...page, id: `${key}-og`, label: "Share image", detail: "No page or default share image.", severity: "warning" });
    }
  }

  for (const [title, keys] of titles) {
    if (keys.length < 2) continue;
    checks.push({
      scope: keys.map((key) => pageTemplate(key).title).join(", "),
      href: `/admin/pages/${keys[1]}`,
      id: `duplicate-${keys.join("-")}`,
      label: "Duplicate titles",
      detail: `“${title}” is used more than once. Each page needs its own.`,
      severity: "warning",
    });
  }

  const missing = media?.missing ?? 0;
  checks.push({
    scope: "Media library",
    href: "/admin/media",
    id: "alt-text",
    label: "Image alt text",
    detail: missing ? `${missing} of ${media?.images ?? 0} images have no alt text.` : "Every image has alt text.",
    severity: missing ? "warning" : "pass",
  });

  const total = checks.reduce((sum, check) => sum + weight(check), 0);
  const passed = checks.filter((check) => check.severity === "pass").reduce((sum, check) => sum + weight(check), 0);
  const order = { critical: 0, warning: 1, pass: 2 } as const;
  return {
    score: total ? Math.round((passed / total) * 100) : 100,
    checks: checks.sort((a, b) => order[a.severity] - order[b.severity]),
    counts: {
      critical: checks.filter((check) => check.severity === "critical").length,
      warning: checks.filter((check) => check.severity === "warning").length,
      pass: checks.filter((check) => check.severity === "pass").length,
    },
  };
}
