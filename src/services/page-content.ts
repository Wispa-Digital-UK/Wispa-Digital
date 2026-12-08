import "server-only";
import { cacheTag } from "next/cache";
import { pages, type PageContent, type PageKey } from "@/config/pages";
import { query, queryOne, transaction } from "@/lib/db";
import { groupsSchema, resolveContent, type GroupMap, type PageDefinition } from "@/lib/page-fields";
import { assertCan } from "@/lib/permissions";
import { cacheTags } from "@/lib/revalidate";
import { PAGE_CONTENT_TABLE, USERS_TABLE, type PageContentRow } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import type { AdminActor } from "@/types/auth";

function resolve<K extends PageKey>(key: K, stored: unknown): PageContent<K> {
  const definition: PageDefinition<GroupMap> = pages[key];
  return resolveContent(definition, stored) as PageContent<K>;
}

/** Public, cached: stored copy merged over the config defaults. */
export async function getPageContent<K extends PageKey>(key: K): Promise<PageContent<K>> {
  "use cache";
  cacheTag(cacheTags.page(key));
  const row = await queryOne<PageContentRow>(`select content from ${PAGE_CONTENT_TABLE} where page_key = $1`, [key]);
  return resolve(key, row?.content);
}

export interface PageSummary {
  key: PageKey;
  updatedAt: Date | null;
  updatedByName: string | null;
}

export async function listPageSummaries(_actor: AdminActor): Promise<PageSummary[]> {
  const rows = await query<PageContentRow>(
    `select p.page_key, p.updated_at, u.name as updated_by_name
     from ${PAGE_CONTENT_TABLE} p left join ${USERS_TABLE} u on u.id = p.updated_by`,
  );
  const byKey = new Map(rows.map((row) => [row.page_key, row]));
  return (Object.keys(pages) as PageKey[]).map((key) => ({
    key,
    updatedAt: byKey.get(key)?.updated_at ?? null,
    updatedByName: byKey.get(key)?.updated_by_name ?? null,
  }));
}

export async function getPageContentForEdit<K extends PageKey>(_actor: AdminActor, key: K): Promise<PageContent<K>> {
  const row = await queryOne<PageContentRow>(`select content from ${PAGE_CONTENT_TABLE} where page_key = $1`, [key]);
  return resolve(key, row?.content);
}

/** Validates against the page's field spec, then stores the whole document. */
export async function updatePageContent(actor: AdminActor, key: PageKey, content: unknown): Promise<void> {
  assertCan(actor, "content:write");
  const definition: PageDefinition<GroupMap> = pages[key];
  const parsed = groupsSchema(definition.groups).parse(content);

  await transaction(async (client) => {
    await client.query(
      `insert into ${PAGE_CONTENT_TABLE} (page_key, content, updated_by) values ($1, $2, $3)
       on conflict (page_key) do update set content = excluded.content, updated_by = excluded.updated_by`,
      [key, JSON.stringify(parsed), actor.userId],
    );
    await logActivity(client, actor, {
      action: "update",
      entityType: "page_content",
      entityId: key,
      summary: `Updated ${definition.title} page content`,
    });
  });
}

/** Removes stored copy so the page falls back to the config defaults. */
export async function resetPageContent(actor: AdminActor, key: PageKey): Promise<void> {
  assertCan(actor, "content:write");
  await transaction(async (client) => {
    await client.query(`delete from ${PAGE_CONTENT_TABLE} where page_key = $1`, [key]);
    await logActivity(client, actor, {
      action: "update",
      entityType: "page_content",
      entityId: key,
      summary: `Reset ${pages[key].title} page content to defaults`,
    });
  });
}
