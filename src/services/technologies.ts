import "server-only";
import { cacheTag } from "next/cache";
import { query, queryOne, transaction } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { cacheTags } from "@/lib/revalidate";
import { TECHNOLOGIES_TABLE, toTechnology } from "@/models/content";
import { logActivity } from "@/services/activity-log";
import { deleteItem, jsonb, moveItem, nextSortOrder, setFlag } from "@/services/shared";
import type { AdminActor } from "@/types/auth";
import type { MoveDirection } from "@/types/common";
import type { Technology, TechnologyRow } from "@/types/models/content";
import type { TechnologyInput } from "@/types/validations";

const ENTITY = "technology";
const ORDER = "category, sort_order, name";

export async function listPublishedTechnologies(): Promise<Technology[]> {
  "use cache";
  cacheTag(cacheTags.technologies);
  const rows = await query<TechnologyRow>(`select * from ${TECHNOLOGIES_TABLE} where is_published order by ${ORDER}`);
  return rows.map(toTechnology);
}

export async function listTechnologies(_actor: AdminActor): Promise<Technology[]> {
  const rows = await query<TechnologyRow>(`select * from ${TECHNOLOGIES_TABLE} order by ${ORDER}`);
  return rows.map(toTechnology);
}

export async function getTechnology(_actor: AdminActor, id: string): Promise<Technology | null> {
  const row = await queryOne<TechnologyRow>(`select * from ${TECHNOLOGIES_TABLE} where id = $1`, [id]);
  return row ? toTechnology(row) : null;
}

const values = (input: TechnologyInput) => [input.name, input.category, jsonb(input.logo), input.description, input.isPublished];

export async function createTechnology(actor: AdminActor, input: TechnologyInput): Promise<Technology> {
  assertCan(actor, "content:write");
  return transaction(async (client) => {
    const sortOrder = await nextSortOrder(client, TECHNOLOGIES_TABLE);
    const row = await queryOne<TechnologyRow>(
      `insert into ${TECHNOLOGIES_TABLE} (name, category, logo, description, is_published, sort_order)
       values ($1, $2, $3, $4, $5, $6) returning *`,
      [...values(input), sortOrder],
      client,
    );
    if (!row) throw new Error("Insert returned no row");
    await logActivity(client, actor, { action: "create", entityType: ENTITY, entityId: row.id, summary: `Added technology “${row.name}”` });
    return toTechnology(row);
  });
}

export async function updateTechnology(actor: AdminActor, id: string, input: TechnologyInput): Promise<Technology> {
  assertCan(actor, "content:write");
  return transaction(async (client) => {
    const row = await queryOne<TechnologyRow>(
      `update ${TECHNOLOGIES_TABLE} set name = $1, category = $2, logo = $3, description = $4, is_published = $5
       where id = $6 returning *`,
      [...values(input), id],
      client,
    );
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: id, summary: `Updated technology “${row.name}”` });
    return toTechnology(row);
  });
}

const tableOptions = { table: TECHNOLOGIES_TABLE, entityType: ENTITY, labelColumn: "name" } as const;

export const deleteTechnology = (actor: AdminActor, id: string) => deleteItem(actor, id, { ...tableOptions, hasSlug: false });
export const moveTechnology = (actor: AdminActor, id: string, direction: MoveDirection) =>
  moveItem(actor, id, direction, { ...tableOptions, scopeColumn: "category" });
export const setTechnologyPublished = (actor: AdminActor, id: string, value: boolean) =>
  setFlag(actor, id, value, { ...tableOptions, column: "is_published" });
