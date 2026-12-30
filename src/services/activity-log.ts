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
import type { ActivityActor, ActivityFilterOptions, ActivityFilters, ActivityInput, ActivityQuery } from "@/types/services";

/** Most rows a CSV export returns. */
const EXPORT_LIMIT = 10_000;

/**
 * Records a mutation. Pass the transaction client so it commits atomically. The actor is staff, or a
 * client (`type: "client"`): signed in to the portal, or answering a proposal by its link with no user id.
 */
export async function logActivity(client: Queryable, actor: ActivityActor, entry: ActivityInput): Promise<void> {
  await query(
    `insert into ${ACTIVITY_LOG_TABLE} (actor_id, actor_email, actor_type, action, entity_type, entity_id, project_id, summary, metadata)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      actor.userId,
      actor.email,
      actor.type ?? "staff",
      entry.action,
      entry.entityType,
      entry.entityId ?? null,
      entry.projectId ?? null,
      entry.summary,
      JSON.stringify(entry.metadata ?? {}),
    ],
    client,
  );
}

/** The log's filters as a where clause; values always go in as parameters. */
function filterSql(filters: ActivityFilters, params: unknown[]): string {
  const where: string[] = [];
  const add = (value: unknown) => {
    params.push(value);
    return `$${params.length}`;
  };
  if (filters.entityType) where.push(`entity_type = ${add(filters.entityType)}`);
  if (filters.action) where.push(`action = ${add(filters.action)}`);
  if (filters.actorEmail) where.push(`actor_email = ${add(filters.actorEmail)}`);
  if (filters.from) where.push(`created_at >= ${add(filters.from)}::date`);
  if (filters.to) where.push(`created_at < ${add(filters.to)}::date + 1`);
  if (filters.search) where.push(`summary ilike ${add(`%${filters.search}%`)}`);
  return where.length ? `where ${where.join(" and ")}` : "";
}

export async function listActivity(actor: AdminActor, options: ActivityQuery): Promise<Paginated<ActivityEntry>> {
  assertCan(actor, "activity:view");
  const params: unknown[] = [];
  const where = filterSql(options, params);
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

/** Every entry the filters match, newest first, for a CSV download. */
export async function exportActivity(actor: AdminActor, filters: ActivityFilters): Promise<ActivityEntry[]> {
  assertCan(actor, "activity:export");
  const params: unknown[] = [];
  const rows = await query<ActivityRow>(
    `select * from ${ACTIVITY_LOG_TABLE} ${filterSql(filters, params)} order by created_at desc limit ${EXPORT_LIMIT}`,
    params,
  );
  return rows.map(toActivityEntry);
}

export async function recentActivity(limit = 8): Promise<ActivityEntry[]> {
  const rows = await query<ActivityRow>(`select * from ${ACTIVITY_LOG_TABLE} order by created_at desc limit $1`, [limit]);
  return rows.map(toActivityEntry);
}

/** One record's history, newest first, for timelines. Callers check the record's own permission. */
export async function listRecordActivity(entityType: string, entityId: string, limit = 20): Promise<ActivityEntry[]> {
  const rows = await query<ActivityRow>(
    `select * from ${ACTIVITY_LOG_TABLE} where entity_type = $1 and entity_id = $2 order by created_at desc limit $3`,
    [entityType, entityId, limit],
  );
  return rows.map(toActivityEntry);
}

/** What happened on a project (its own changes and everything logged against it), newest first. Callers check projects:view. */
export async function listProjectActivity(projectId: string, page: number, pageSize: number): Promise<Paginated<ActivityEntry>> {
  // $1 is compared with a uuid column and a text one, so it is cast both ways: Postgres can't infer one type for it.
  const where = `where project_id = $1::uuid or (entity_type = 'project' and entity_id = $1::text)`;
  const [rows, count] = await Promise.all([
    query<ActivityRow>(`select * from ${ACTIVITY_LOG_TABLE} ${where} order by created_at desc limit ${pageSize} offset ${(page - 1) * pageSize}`, [projectId]),
    queryOne<CountRow>(`select count(*)::int as total from ${ACTIVITY_LOG_TABLE} ${where}`, [projectId]),
  ]);
  return { items: rows.map(toActivityEntry), total: count?.total ?? 0, page, pageSize };
}

/** The values the log's filters offer: kinds of record, actions and people that appear in it. */
export async function activityFilterOptions(): Promise<ActivityFilterOptions> {
  const [entityTypes, actions, actors] = await Promise.all([
    query<{ value: string }>(`select distinct entity_type as value from ${ACTIVITY_LOG_TABLE} order by 1`),
    query<{ value: string }>(`select distinct action as value from ${ACTIVITY_LOG_TABLE} order by 1`),
    query<{ value: string }>(`select distinct actor_email as value from ${ACTIVITY_LOG_TABLE} order by 1`),
  ]);
  const values = (rows: { value: string }[]) => rows.map((row) => row.value);
  return { entityTypes: values(entityTypes), actions: values(actions), actors: values(actors) };
}

/** What happened to candidates is kept, with who removed one for good: only a removal takes it away. */
export const KEPT_ENTITIES: readonly string[] = ["job_application", "interview"];

/** Removes one entry. Not itself logged: the log is what's being cleaned up. */
export async function deleteActivity(actor: AdminActor, id: string): Promise<void> {
  assertCan(actor, "activity:delete");
  const row = await queryOne<{ id: string }>(`delete from ${ACTIVITY_LOG_TABLE} where id = $1 and entity_type <> all($2) returning id`, [id, KEPT_ENTITIES]);
  if (!row) throw new NotFoundError();
}

/** Removes every entry, or only those about one kind of record, but never a candidate's history. Returns how many went. */
export async function clearActivity(actor: AdminActor, entityType: string | null): Promise<number> {
  assertCan(actor, "activity:delete");
  const rows = entityType
    ? await query<{ id: string }>(`delete from ${ACTIVITY_LOG_TABLE} where entity_type = $1 and entity_type <> all($2) returning id`, [entityType, KEPT_ENTITIES])
    : await query<{ id: string }>(`delete from ${ACTIVITY_LOG_TABLE} where entity_type <> all($1) returning id`, [KEPT_ENTITIES]);
  return rows.length;
}
