import "server-only";
import { queryOne, transaction, type Queryable } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import type { OrderedTable } from "@/models/content";
import { logActivity } from "@/services/activity-log";
import type { AdminActor } from "@/types/auth";

/*
 * Helpers shared by the content services. Table and column names here always
 * come from model constants, never from user input.
 */

export async function nextSortOrder(client: Queryable, table: OrderedTable): Promise<number> {
  const row = await queryOne<{ next: number }>(`select coalesce(max(sort_order), -1) + 1 as next from ${table}`, [], client);
  return row?.next ?? 0;
}

interface MoveOptions {
  table: OrderedTable;
  entityType: string;
  labelColumn: string;
  /** Extra column that partitions ordering, e.g. technologies by category. */
  scopeColumn?: string;
}

/** Swaps an item with its neighbour in display order. */
export async function moveItem(
  actor: AdminActor,
  id: string,
  direction: "up" | "down",
  options: MoveOptions,
): Promise<void> {
  assertCan(actor, "content:write");
  const { table, entityType, labelColumn, scopeColumn } = options;

  await transaction(async (client) => {
    const current = await queryOne<{ id: string; sort_order: number; label: string; scope: string | null }>(
      `select id, sort_order, ${labelColumn} as label, ${scopeColumn ? scopeColumn : "null"} as scope
       from ${table} where id = $1 for update`,
      [id],
      client,
    );
    if (!current) throw new NotFoundError();

    const comparator = direction === "up" ? "<" : ">";
    const order = direction === "up" ? "desc" : "asc";
    const scopeFilter = scopeColumn ? `and ${scopeColumn} = $3` : "";
    const params: unknown[] = [current.sort_order, id];
    if (scopeColumn) params.push(current.scope);

    const neighbour = await queryOne<{ id: string; sort_order: number }>(
      `select id, sort_order from ${table}
       where (sort_order ${comparator} $1 or (sort_order = $1 and id ${comparator} $2)) and id <> $2 ${scopeFilter}
       order by sort_order ${order}, id ${order} limit 1 for update`,
      params,
      client,
    );
    if (!neighbour) return;

    // Equal sort orders (e.g. after imports) still need a strict swap.
    const neighbourOrder = neighbour.sort_order === current.sort_order
      ? current.sort_order + (direction === "up" ? -1 : 1)
      : neighbour.sort_order;

    await client.query(`update ${table} set sort_order = $1 where id = $2`, [neighbourOrder, id]);
    await client.query(`update ${table} set sort_order = $1 where id = $2`, [current.sort_order, neighbour.id]);
    await logActivity(client, actor, {
      action: "reorder",
      entityType,
      entityId: id,
      summary: `Moved “${current.label}” ${direction}`,
    });
  });
}

interface FlagOptions {
  table: OrderedTable;
  entityType: string;
  labelColumn: string;
  column: "is_published" | "is_open" | "is_featured";
}

/** Toggles a boolean column. Returns the item's slug (null if the table has none). */
export async function setFlag(
  actor: AdminActor,
  id: string,
  value: boolean,
  options: FlagOptions,
): Promise<{ slug: string | null }> {
  assertCan(actor, "content:write");
  const { table, entityType, labelColumn, column } = options;
  const hasSlug = table !== "team_members" && table !== "testimonials" && table !== "technologies";

  return transaction(async (client) => {
    const row = await queryOne<{ label: string; slug: string | null }>(
      `update ${table} set ${column} = $1 where id = $2
       returning ${labelColumn} as label, ${hasSlug ? "slug" : "null"} as slug`,
      [value, id],
      client,
    );
    if (!row) throw new NotFoundError();
    const verb = column === "is_featured" ? (value ? "Featured" : "Unfeatured") : value ? "Published" : "Unpublished";
    await logActivity(client, actor, {
      action: value ? "publish" : "unpublish",
      entityType,
      entityId: id,
      summary: `${verb} “${row.label}”`,
      metadata: { column },
    });
    return { slug: row.slug };
  });
}

/** Deletes a row and logs it. Returns the deleted row's label and slug. */
export async function deleteItem(
  actor: AdminActor,
  id: string,
  options: { table: OrderedTable | "blog_posts"; entityType: string; labelColumn: string; hasSlug: boolean },
): Promise<{ label: string; slug: string | null }> {
  assertCan(actor, "content:write");
  const { table, entityType, labelColumn, hasSlug } = options;
  return transaction(async (client) => {
    const row = await queryOne<{ label: string; slug: string | null }>(
      `delete from ${table} where id = $1 returning ${labelColumn} as label, ${hasSlug ? "slug" : "null"} as slug`,
      [id],
      client,
    );
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, { action: "delete", entityType, entityId: id, summary: `Deleted “${row.label}”` });
    return row;
  });
}

/** Serialises a value for a jsonb parameter (null stays SQL null). */
export const jsonb = (value: unknown): string | null => (value === null || value === undefined ? null : JSON.stringify(value));
