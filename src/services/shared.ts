import "server-only";
import { query, queryOne, transaction } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { logActivity } from "@/services/activity-log";
import type { AdminActor } from "@/types/auth";
import type { Queryable } from "@/types/db";
import type { OrderedTable } from "@/types/models/content";
import type { DeletedItem, DeleteOptions, FlagOptions, MoveOptions } from "@/types/services";

/*
 * Helpers shared by the content services. Table and column names here always
 * come from model constants, never from user input.
 */

export async function nextSortOrder(client: Queryable, table: OrderedTable): Promise<number> {
  const row = await queryOne<{ next: number }>(`select coalesce(max(sort_order), -1) + 1 as next from ${table}`, [], client);
  return row?.next ?? 0;
}

/**
 * Moves an item to `position` (0-based) in display order, as a drag in the admin list does, then
 * renumbers the list (or the item's scope, e.g. its technology category) 0, 1, 2… so ties can't remain.
 * A list that shows only some of the items names the one whose place it takes instead.
 */
export async function moveItem(actor: AdminActor, id: string, position: number | { over: string }, options: MoveOptions): Promise<void> {
  assertCan(actor, `${options.module ?? "content"}:edit`);
  const { table, entityType, labelColumn, scopeColumn } = options;

  await transaction(async (client) => {
    const current = await queryOne<{ label: string; scope: string | null }>(
      `select ${labelColumn} as label, ${scopeColumn ? scopeColumn : "null"} as scope from ${table} where id = $1`,
      [id],
      client,
    );
    if (!current) throw new NotFoundError();

    // The whole list, locked, in the order the admin lists show it (sort order, then label).
    const ids = (
      await query<{ id: string }>(
        `select id from ${table} ${scopeColumn ? `where ${scopeColumn} = $1` : ""}
         order by sort_order, ${labelColumn}, id for update`,
        scopeColumn ? [current.scope] : [],
        client,
      )
    ).map((row) => row.id);

    const from = ids.indexOf(id);
    const to = typeof position === "number" ? Math.min(position, ids.length - 1) : ids.indexOf(position.over);
    if (to === -1) throw new NotFoundError();
    if (from === -1 || from === to) return;
    ids.splice(from, 1);
    ids.splice(to, 0, id);

    // One statement; rows already at their number are left alone.
    await client.query(
      `update ${table} as t set sort_order = v.position - 1
       from unnest($1::uuid[]) with ordinality as v(id, position)
       where t.id = v.id and t.sort_order <> v.position - 1`,
      [ids],
    );
    await logActivity(client, actor, {
      action: "reorder",
      entityType,
      entityId: id,
      summary: `Moved “${current.label}” to position ${to + 1}`,
      metadata: { from: from + 1, to: to + 1 },
    });
  });
}

/** Toggles a boolean column. Returns the item's slug (null if the table has none). */
export async function setFlag(
  actor: AdminActor,
  id: string,
  value: boolean,
  options: FlagOptions,
): Promise<Pick<DeletedItem, "slug">> {
  assertCan(actor, `${options.module ?? "content"}:publish`);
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
  options: DeleteOptions,
): Promise<DeletedItem> {
  assertCan(actor, `${options.module ?? "content"}:delete`);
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
