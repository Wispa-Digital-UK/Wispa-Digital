import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { query, queryOne, transaction } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { cacheTags } from "@/lib/revalidate";
import { seoBaseUrl } from "@/lib/seo";
import { SCHEMAS_TABLE, toSeoSchema } from "@/models/seo";
import { logActivity } from "@/services/activity-log";
import { getSeoSettings } from "@/services/seo";
import { getSiteSettings } from "@/services/site-settings";
import type { AdminActor } from "@/types/auth";
import type { SeoSchema, SeoSchemaRow } from "@/types/models/seo";
import type { JsonLdSite } from "@/types/seo";
import type { SeoSchemaInput } from "@/types/validations";

const ENTITY = "seo_schema";

/** The site's name and canonical address, which blank structured-data fields fall back to. Both reads are cached. */
export async function getJsonLdSite(): Promise<JsonLdSite> {
  const [seo, settings] = await Promise.all([getSeoSettings(), getSiteSettings()]);
  return { name: settings.siteName, url: seoBaseUrl(seo) };
}

/** Public, cached until structured data is saved. A database outage leaves pages without it rather than down. */
export async function getPublishedSchemas(): Promise<SeoSchema[]> {
  "use cache";
  cacheTag(cacheTags.schemas);
  try {
    const rows = await query<SeoSchemaRow>(`select * from ${SCHEMAS_TABLE} where is_enabled order by sort_order, created_at`);
    cacheLife("max");
    return rows.map(toSeoSchema);
  } catch (error) {
    console.error("[seo] could not load structured data", error);
    cacheLife("default");
    return [];
  }
}

export async function listSchemas(actor: AdminActor): Promise<SeoSchema[]> {
  assertCan(actor, "seo:manage");
  const rows = await query<SeoSchemaRow>(`select * from ${SCHEMAS_TABLE} order by target, sort_order, created_at`);
  return rows.map(toSeoSchema);
}

export async function getSchema(actor: AdminActor, id: string): Promise<SeoSchema | null> {
  assertCan(actor, "seo:manage");
  const row = await queryOne<SeoSchemaRow>(`select * from ${SCHEMAS_TABLE} where id = $1`, [id]);
  return row ? toSeoSchema(row) : null;
}

export async function createSchema(actor: AdminActor, input: SeoSchemaInput): Promise<SeoSchema> {
  assertCan(actor, "seo:manage");
  return transaction(async (client) => {
    const row = await queryOne<SeoSchemaRow>(
      `insert into ${SCHEMAS_TABLE} (type, name, target, data, is_enabled, sort_order)
       values ($1, $2, $3, $4, $5, (select coalesce(max(sort_order), 0) + 1 from ${SCHEMAS_TABLE})) returning *`,
      [input.schema.type, input.name, input.target, JSON.stringify(input.schema.data), input.isEnabled],
      client,
    );
    if (!row) throw new Error("Insert returned no row");
    await logActivity(client, actor, { action: "create", entityType: ENTITY, entityId: row.id, summary: `Added ${row.type} structured data “${row.name}”` });
    return toSeoSchema(row);
  });
}

export async function updateSchema(actor: AdminActor, id: string, input: SeoSchemaInput): Promise<SeoSchema> {
  assertCan(actor, "seo:manage");
  return transaction(async (client) => {
    const row = await queryOne<SeoSchemaRow>(
      `update ${SCHEMAS_TABLE} set type = $1, name = $2, target = $3, data = $4, is_enabled = $5 where id = $6 returning *`,
      [input.schema.type, input.name, input.target, JSON.stringify(input.schema.data), input.isEnabled, id],
      client,
    );
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: id, summary: `Updated structured data “${row.name}”` });
    return toSeoSchema(row);
  });
}

export async function setSchemaEnabled(actor: AdminActor, id: string, enabled: boolean): Promise<void> {
  assertCan(actor, "seo:manage");
  await transaction(async (client) => {
    const row = await queryOne<SeoSchemaRow>(`update ${SCHEMAS_TABLE} set is_enabled = $2 where id = $1 returning *`, [id, enabled], client);
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, {
      action: enabled ? "publish" : "unpublish",
      entityType: ENTITY,
      entityId: id,
      summary: `${enabled ? "Turned on" : "Turned off"} structured data “${row.name}”`,
    });
  });
}

export async function deleteSchema(actor: AdminActor, id: string): Promise<void> {
  assertCan(actor, "seo:manage");
  await transaction(async (client) => {
    const row = await queryOne<SeoSchemaRow>(`delete from ${SCHEMAS_TABLE} where id = $1 returning *`, [id], client);
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, { action: "delete", entityType: ENTITY, entityId: id, summary: `Deleted structured data “${row.name}”` });
  });
}
