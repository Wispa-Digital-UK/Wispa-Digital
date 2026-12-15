import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { query, queryOne, transaction } from "@/lib/db";
import { defaultDocument, pageKeys, pageTemplate, parseDocument, resolveDocument, sectionDefinition } from "@/lib/page-builder";
import { assertCan } from "@/lib/permissions";
import { cacheTags } from "@/lib/revalidate";
import { PAGE_CONTENT_TABLE, USERS_TABLE } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import type { AdminActor } from "@/types/auth";
import type { PageContentRow } from "@/types/models/system";
import type { PageDocument, PageKey, PageSummary } from "@/types/page-builder";

async function readStored(key: PageKey): Promise<unknown> {
  const row = await queryOne<PageContentRow>(`select content from ${PAGE_CONTENT_TABLE} where page_key = $1`, [key]);
  return row?.content;
}

/**
 * Public, cached until the page is saved: the page's sections and SEO. If the database
 * can't be reached the template's layout is served, so the site never goes down with it.
 */
export async function getPageDocument(key: PageKey): Promise<PageDocument> {
  "use cache";
  cacheTag(cacheTags.page(key));
  try {
    const stored = await readStored(key);
    cacheLife("max");
    return resolveDocument(key, stored);
  } catch (error) {
    console.error(`[pages] could not load "${key}", serving its default layout`, error);
    cacheLife("default");
    return defaultDocument(key);
  }
}

export async function getPageDocumentForEdit(_actor: AdminActor, key: PageKey): Promise<PageDocument> {
  return resolveDocument(key, await readStored(key));
}

/** Every editable page with its section layout, SEO state and last edit, for the Pages list. */
export async function listPageSummaries(_actor: AdminActor): Promise<PageSummary[]> {
  const rows = await query<PageContentRow>(
    `select p.page_key, p.content, p.updated_at, u.name as updated_by_name
     from ${PAGE_CONTENT_TABLE} p left join ${USERS_TABLE} u on u.id = p.updated_by`,
  );
  const byKey = new Map(rows.map((row) => [row.page_key, row]));
  return pageKeys.map((key) => {
    const row = byKey.get(key);
    const { sections, seo } = resolveDocument(key, row?.content);
    return {
      key,
      updatedAt: row?.updated_at ?? null,
      updatedByName: row?.updated_by_name ?? null,
      sections: sections.map(({ id, type, tone, hidden }) => ({ id, label: sectionDefinition(type).label, tone, hidden })),
      customSeo: Boolean(seo.metaTitle || seo.metaDescription),
      hasShareImage: Boolean(seo.ogImage),
    };
  });
}

/** Validates the editor's document against the page's template and section specs, then stores it. */
export async function savePageDocument(actor: AdminActor, key: PageKey, input: unknown): Promise<PageDocument> {
  assertCan(actor, "content:write");
  const document = parseDocument(key, input);

  await transaction(async (client) => {
    await client.query(
      `insert into ${PAGE_CONTENT_TABLE} (page_key, content, updated_by) values ($1, $2, $3)
       on conflict (page_key) do update set content = excluded.content, updated_by = excluded.updated_by`,
      [key, JSON.stringify(document), actor.userId],
    );
    await logActivity(client, actor, {
      action: "update",
      entityType: "page_content",
      entityId: key,
      summary: `Updated the ${pageTemplate(key).title} page`,
    });
  });
  return document;
}

/** Removes the stored document so the page falls back to its template's layout. */
export async function resetPageDocument(actor: AdminActor, key: PageKey): Promise<PageDocument> {
  assertCan(actor, "content:write");
  await transaction(async (client) => {
    await client.query(`delete from ${PAGE_CONTENT_TABLE} where page_key = $1`, [key]);
    await logActivity(client, actor, {
      action: "update",
      entityType: "page_content",
      entityId: key,
      summary: `Reset the ${pageTemplate(key).title} page to its default layout`,
    });
  });
  return defaultDocument(key);
}
