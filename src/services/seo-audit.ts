import "server-only";
import { DESCRIPTION_RANGE, TITLE_RANGE } from "@/config/seo";
import { query, queryOne } from "@/lib/db";
import { pageKeys, resolveDocument } from "@/lib/page-builder";
import { assertCan } from "@/lib/permissions";
import { isPrivatePath } from "@/lib/seo-paths";
import { collectInternalLinks } from "@/lib/seo-links";
import { entryDescription, entryTitle, lengthStatus } from "@/lib/seo-score";
import { BLOG_POSTS_TABLE } from "@/models/content";
import { NOT_FOUND_TABLE, REDIRECTS_TABLE } from "@/models/seo";
import { MEDIA_TABLE } from "@/models/system";
import { listPublicPaths } from "@/services/public-paths";
import { readPageRows, readSeo } from "@/services/seo";
import { listSeoEntries } from "@/services/seo-entries";
import type { AdminActor } from "@/types/auth";
import type { PageRows, SeoAudit, SeoCheck, SeoEntry } from "@/types/seo";

/** Weights: blocking search engines outweighs every polish item. */
const weight = (check: SeoCheck) => (check.id === "robots" ? 4 : check.severity === "critical" ? 2 : 1);

const LENGTH_DETAIL = {
  missing: (noun: string) => `No ${noun}.`,
  long: (length: number, [, max]: readonly [number, number]) => `${length} characters. Google shows about ${max}; the rest is cut off.`,
  short: (length: number, [min, max]: readonly [number, number]) => `${length} characters. Aim for ${min}–${max} so it says enough.`,
};

function lengthCheck(base: Omit<SeoCheck, "severity" | "detail">, value: string, range: readonly [number, number], noun: string): SeoCheck {
  const length = value.trim().length;
  const status = lengthStatus(length, range);
  if (status === "missing") return { ...base, severity: "critical", detail: LENGTH_DETAIL.missing(noun) };
  if (status === "good") return { ...base, severity: "pass", detail: `${length} characters.` };
  return { ...base, severity: "warning", detail: LENGTH_DETAIL[status](length, range) };
}

/** Pages or posts sharing one title or description: each should describe itself. */
function duplicates(entries: SeoEntry[], read: (entry: SeoEntry) => string, noun: string): SeoCheck[] {
  const groups = new Map<string, SeoEntry[]>();
  for (const entry of entries) {
    const key = read(entry).trim().toLowerCase();
    if (key) groups.set(key, [...(groups.get(key) ?? []), entry]);
  }
  return [...groups.values()]
    .filter((group) => group.length > 1)
    .map((group) => ({
      id: `duplicate-${noun}-${group.map((entry) => entry.id).join("-")}`,
      scope: group.map((entry) => entry.label).join(", "),
      href: group[1].editHref,
      label: `Duplicate ${noun}s`,
      detail: `“${read(group[0])}” is used ${group.length} times. Each page needs its own.`,
      severity: "warning" as const,
    }));
}

/** What the broken-link check reads: every live address, enabled redirects, and published post bodies. */
const readLinkTargets = () =>
  Promise.all([
    listPublicPaths(),
    query<{ source_path: string }>(`select source_path from ${REDIRECTS_TABLE} where is_enabled`),
    query<{ id: string; body: unknown }>(`select id, body from ${BLOG_POSTS_TABLE} where status = 'published' and published_at <= now()`),
  ]);

/** Internal links in page content and published posts that lead nowhere: no page, and no redirect either. */
function brokenLinkChecks(
  entries: SeoEntry[],
  pageRows: PageRows,
  [livePaths, redirects, posts]: Awaited<ReturnType<typeof readLinkTargets>>,
): SeoCheck[] {
  const reachable = new Set([...livePaths, ...redirects.map((row) => row.source_path)]);
  const sources = [
    ...pageKeys.map((key) => ({ id: key, content: resolveDocument(key, pageRows.get(key)?.content) })),
    ...posts.map((post) => ({ id: post.id, content: post.body })),
  ];

  return sources.flatMap(({ id, content }) => {
    const entry = entries.find((item) => item.id === id);
    const broken = [...collectInternalLinks(content)].filter((path) => !reachable.has(path) && !isPrivatePath(path));
    if (!entry || !broken.length) return [];
    return [
      {
        id: `links-${id}`,
        scope: entry.label,
        href: entry.editHref,
        label: broken.length === 1 ? "Broken link" : `${broken.length} broken links`,
        detail: `Links to ${broken.slice(0, 3).join(", ")}${broken.length > 3 ? "…" : ""}, which doesn't exist. Fix the link or add a redirect.`,
        severity: "warning" as const,
      },
    ];
  });
}

/**
 * The SEO health check: site-wide settings, every page and live post (title, description, share image,
 * duplicates), broken internal links, addresses visitors hit that 404, and media alt text and posters.
 */
export async function getSeoAudit(actor: AdminActor): Promise<SeoAudit> {
  assertCan(actor, "seo:manage");
  // One round of queries in parallel: the database is a long round trip away, so stages add up.
  const [seo, entries, pageRows, media, misses, linkTargets] = await Promise.all([
    readSeo(),
    listSeoEntries(actor),
    readPageRows(),
    queryOne<{ images: number; missing_alt: number; videos: number; missing_poster: number }>(
      `select count(*) filter (where kind = 'image')::int as images,
              count(*) filter (where kind = 'image' and btrim(alt) = '')::int as missing_alt,
              count(*) filter (where kind = 'video')::int as videos,
              count(*) filter (where kind = 'video' and poster is null)::int as missing_poster
       from ${MEDIA_TABLE}`,
    ),
    query<{ path: string; hits: number }>(
      `select path, hits from ${NOT_FOUND_TABLE} where hits >= 2 and last_seen > now() - interval '30 days' order by hits desc limit 5`,
    ),
    readLinkTargets(),
  ]);
  const live = entries.filter((entry) => !entry.draft);

  const site = { scope: "Site-wide", href: "/admin/seo/settings" };
  const checks: SeoCheck[] = [
    seo.robotsIndex
      ? { ...site, id: "robots", label: "Search engines can index the site", detail: "robots.txt allows crawling.", severity: "pass" }
      : { ...site, id: "robots", label: "Search engines are blocked", detail: "Turn on “Allow search engines” before launch.", severity: "critical" },
    lengthCheck({ ...site, id: "default-title", label: "Default meta title" }, seo.seoTitle, TITLE_RANGE, "default title"),
    lengthCheck({ ...site, id: "default-description", label: "Default meta description" }, seo.seoDescription, DESCRIPTION_RANGE, "default description"),
    seo.ogImage
      ? { ...site, id: "og-image", label: "Default share image", detail: "Links shared on social show an image.", severity: "pass" }
      : { ...site, id: "og-image", label: "Default share image", detail: "No image: pages without their own show a blank card when shared.", severity: "warning" },
    seo.googleSiteVerification
      ? { ...site, id: "search-console", label: "Google Search Console", detail: "Verification tag is on every page.", severity: "pass" }
      : { ...site, id: "search-console", label: "Google Search Console", detail: "Add the verification code to see search data.", severity: "warning" },
  ];

  for (const entry of live) {
    const base = { scope: entry.label, href: entry.editHref };
    checks.push(
      lengthCheck({ ...base, id: `${entry.id}-title`, label: "Meta title" }, entryTitle(entry, seo.titleTemplate), TITLE_RANGE, "title"),
      lengthCheck({ ...base, id: `${entry.id}-description`, label: "Meta description" }, entryDescription(entry), DESCRIPTION_RANGE, "description"),
    );
  }

  checks.push(
    ...duplicates(live, (entry) => entryTitle(entry, seo.titleTemplate), "title"),
    ...duplicates(live, entryDescription, "description"),
    ...brokenLinkChecks(live, pageRows, linkTargets),
    ...misses.map((miss) => ({
      id: `404-${miss.path}`,
      scope: "Visitors",
      href: `/admin/seo/redirects?from=${encodeURIComponent(miss.path)}`,
      label: `${miss.path} doesn't exist`,
      detail: `${miss.hits} visits in the last 30 days ended on the 404 page. Redirect it to the right page.`,
      severity: "warning" as const,
    })),
  );

  const missingAlt = media?.missing_alt ?? 0;
  checks.push({
    scope: "Media library",
    href: "/admin/media?type=image",
    id: "alt-text",
    label: "Image alt text",
    detail: missingAlt ? `${missingAlt} of ${media?.images ?? 0} images have no alt text.` : "Every image has alt text.",
    severity: missingAlt ? "warning" : "pass",
  });
  if (media?.missing_poster) {
    checks.push({
      scope: "Media library",
      href: "/admin/media?type=video",
      id: "video-posters",
      label: "Video posters",
      detail: `${media.missing_poster} of ${media.videos} videos have no poster, so they show a blank frame until played.`,
      severity: "warning",
    });
  }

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
