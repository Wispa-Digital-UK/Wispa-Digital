import "server-only";
import { ADMIN_PAGE_SIZE } from "@/config/admin-nav";
import { query, queryOne, type Queryable } from "@/lib/db";
import { assertCan } from "@/lib/permissions";
import { ACTIVITY_LOG_TABLE, toActivityEntry, type ActivityAction, type ActivityEntry, type ActivityRow } from "@/models/system";
import type { AdminActor } from "@/types/auth";
import type { Paginated } from "@/types/content";

export interface ActivityInput {
  action: ActivityAction;
  entityType: string;
  entityId?: string | null;
  summary: string;
  metadata?: Record<string, unknown>;
}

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
  options: { page: number; entityType?: string },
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
    queryOne<{ total: number }>(`select count(*)::int as total from ${ACTIVITY_LOG_TABLE} ${where}`, params),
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
