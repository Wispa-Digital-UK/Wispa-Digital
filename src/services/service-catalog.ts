import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { query, queryOne, transaction } from "@/lib/db";
import { NotFoundError, rethrowUnique } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { cacheTags } from "@/lib/revalidate";
import { SERVICES_TABLE, toService } from "@/models/content";
import { logActivity } from "@/services/activity-log";
import { deleteItem, jsonb, moveItem, nextSortOrder, setFlag } from "@/services/shared";
import type { AdminActor } from "@/types/auth";
import type { SlugRow } from "@/types/db";
import type { Service, ServiceRow } from "@/types/models/content";
import type { SavedService } from "@/types/services";
import type { ServiceInput } from "@/types/validations";

const ENTITY = "service";
const SLUG_TAKEN = "Another service already uses this slug.";

// --- Public (cached) -----------------------------------------------------------

export async function listPublishedServices(): Promise<Service[]> {
  "use cache";
  cacheTag(cacheTags.services);
  cacheLife("max");
  const rows = await query<ServiceRow>(
    `select * from ${SERVICES_TABLE} where is_published order by sort_order, title`,
  );
  return rows.map(toService);
}

export async function getPublishedService(slug: string): Promise<Service | null> {
  "use cache";
  cacheTag(cacheTags.services, cacheTags.item("services", slug));
  cacheLife("max");
  const row = await queryOne<ServiceRow>(
    `select * from ${SERVICES_TABLE} where slug = $1 and is_published`,
    [slug],
  );
  return row ? toService(row) : null;
}

// --- Admin ---------------------------------------------------------------------

export async function listServices(_actor: AdminActor): Promise<Service[]> {
  const rows = await query<ServiceRow>(`select * from ${SERVICES_TABLE} order by sort_order, title`);
  return rows.map(toService);
}

export async function getService(_actor: AdminActor, id: string): Promise<Service | null> {
  const row = await queryOne<ServiceRow>(`select * from ${SERVICES_TABLE} where id = $1`, [id]);
  return row ? toService(row) : null;
}

export async function createService(actor: AdminActor, input: ServiceInput): Promise<Service> {
  assertCan(actor, "content:write");
  try {
    return await transaction(async (client) => {
      const sortOrder = await nextSortOrder(client, SERVICES_TABLE);
      const row = await queryOne<ServiceRow>(
        `insert into ${SERVICES_TABLE}
           (slug, title, icon, short_description, headline, intro, items, related, is_speciality, cover, seo_title, seo_description, sort_order, is_published)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14) returning *`,
        [
          input.slug,
          input.title,
          input.icon,
          input.shortDescription,
          input.headline,
          input.intro,
          jsonb(input.items),
          input.related,
          input.isSpeciality,
          jsonb(input.cover),
          input.seoTitle,
          input.seoDescription,
          sortOrder,
          input.isPublished,
        ],
        client,
      );
      if (!row) throw new Error("Insert returned no row");
      await logActivity(client, actor, { action: "create", entityType: ENTITY, entityId: row.id, summary: `Created service “${row.title}”` });
      return toService(row);
    });
  } catch (error) {
    rethrowUnique(error, "slug", SLUG_TAKEN);
  }
}

/** Returns the previous slug too, so both old and new URLs are revalidated. */
export async function updateService(
  actor: AdminActor,
  id: string,
  input: ServiceInput,
): Promise<SavedService> {
  assertCan(actor, "content:write");
  try {
    return await transaction(async (client) => {
      const previous = await queryOne<SlugRow>(`select slug from ${SERVICES_TABLE} where id = $1 for update`, [id], client);
      if (!previous) throw new NotFoundError();
      const row = await queryOne<ServiceRow>(
        `update ${SERVICES_TABLE} set
           slug = $2, title = $3, icon = $4, short_description = $5, headline = $6, intro = $7, items = $8,
           related = $9, is_speciality = $10, cover = $11, seo_title = $12, seo_description = $13, is_published = $14
         where id = $1 returning *`,
        [
          id,
          input.slug,
          input.title,
          input.icon,
          input.shortDescription,
          input.headline,
          input.intro,
          jsonb(input.items),
          input.related,
          input.isSpeciality,
          jsonb(input.cover),
          input.seoTitle,
          input.seoDescription,
          input.isPublished,
        ],
        client,
      );
      if (!row) throw new NotFoundError();
      await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: id, summary: `Updated service “${row.title}”` });
      return { service: toService(row), previousSlug: previous.slug };
    });
  } catch (error) {
    rethrowUnique(error, "slug", SLUG_TAKEN);
  }
}

const tableOptions = { table: SERVICES_TABLE, entityType: ENTITY, labelColumn: "title" } as const;

export const deleteService = (actor: AdminActor, id: string) => deleteItem(actor, id, { ...tableOptions, hasSlug: true });
export const moveService = (actor: AdminActor, id: string, position: number) => moveItem(actor, id, position, tableOptions);
export const setServicePublished = (actor: AdminActor, id: string, value: boolean) =>
  setFlag(actor, id, value, { ...tableOptions, column: "is_published" });
