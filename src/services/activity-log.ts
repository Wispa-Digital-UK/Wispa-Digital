import "server-only";
import { ADMIN_PAGE_SIZE } from "@/config/admin-nav";
import { query, queryOne } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { ACTIVITY_LOG_TABLE, toActivityEntry } from "@/models/system";
import type { AdminActor } from "@/types/auth";
import type { Paginated } from "@/types/content";
import type { CountRow, Queryable } from "@/types/db";
import type { ActivityEntry, ActivityRow } from "@/types/models/system";
import type { ActivityInput, ActivityQuery } from "@/types/services";

/** Records an admin mutation. Pass the transaction client so it commits atomically. */
export async function logActivity(client: Queryable, actor: AdminActor, entry: ActivityInput): Promise<void> {
  await query(
    `insert into ${ACTIVITY_LOG_TABLE} (actor_id, actor_email, action, entity_type, entity_id, summary, metadata)
     values ($1, $2, $3, $4, $5, $6, $7)`,
    [
      actor.userId,
      actor.email,
      entry.action,
      entry.entityType,
      entry.entityId ?? null,
      entry.summary,
      JSON.stringify(entry.metadata ?? {}),
    ],
    client,
  );
}

export async function listActivity(
  actor: AdminActor,
  options: ActivityQuery,
): Promise<Paginated<ActivityEntry>> {
  assertCan(actor, "activity:read");
  const params: unknown[] = [];
  let where = "";
  if (options.entityType) {
    params.push(options.entityType);
    where = `where entity_type = $${params.length}`;
  }
  const offset = (options.page - 1) * ADMIN_PAGE_SIZE;
  const [rows, count] = await Promise.all([
    query<ActivityRow>(
      `select * from ${ACTIVITY_LOG_TABLE} ${where} order by created_at desc limit ${ADMIN_PAGE_SIZE} offset ${offset}`,
      params,
    ),
    queryOne<CountRow>(`select count(*)::int as total from ${ACTIVITY_LOG_TABLE} ${where}`, params),
  ]);
  return { items: rows.map(toActivityEntry), total: count?.total ?? 0, page: options.page, pageSize: ADMIN_PAGE_SIZE };
}

export async function recentActivity(limit = 8): Promise<ActivityEntry[]> {
  const rows = await query<ActivityRow>(`select * from ${ACTIVITY_LOG_TABLE} order by created_at desc limit $1`, [limit]);
  return rows.map(toActivityEntry);
}

export async function activityEntityTypes(): Promise<string[]> {
  const rows = await query<{ entity_type: string }>(
    `select distinct entity_type from ${ACTIVITY_LOG_TABLE} order by entity_type`,
  );
  return rows.map((row) => row.entity_type);
}

/** Removes one entry. Not itself logged: the log is what's being cleaned up. */
export async function deleteActivity(actor: AdminActor, id: string): Promise<void> {
  assertCan(actor, "activity:delete");
  const row = await queryOne<{ id: string }>(`delete from ${ACTIVITY_LOG_TABLE} where id = $1 returning id`, [id]);
  if (!row) throw new NotFoundError();
}

/** Removes every entry, or only those about one kind of record. Returns how many went. */
export async function clearActivity(actor: AdminActor, entityType: string | null): Promise<number> {
  assertCan(actor, "activity:delete");
  const rows = entityType
    ? await query<{ id: string }>(`delete from ${ACTIVITY_LOG_TABLE} where entity_type = $1 returning id`, [entityType])
    : await query<{ id: string }>(`delete from ${ACTIVITY_LOG_TABLE} returning id`);
  return rows.length;
}
