import "server-only";
import { ADMIN_PAGE_SIZE } from "@/config/admin-nav";
import { query, queryOne } from "@/lib/db";
import { assertCan } from "@/lib/permissions";
import { CLIENTS_TABLE, LEADS_TABLE, toClient } from "@/models/crm";
import type { AdminActor } from "@/types/auth";
import type { Paginated } from "@/types/content";
import type { CountRow } from "@/types/db";
import type { Client, ClientRow } from "@/types/models/crm";
import type { ClientFilters, ClientQuery } from "@/types/services";

/** Most rows a CSV export returns. */
const EXPORT_LIMIT = 5000;

const selectClient = `
  select c.*,
    (select count(*)::int from ${LEADS_TABLE} l where l.client_id = c.id) as lead_count,
    (select sum(l.budget) from ${LEADS_TABLE} l where l.client_id = c.id and l.stage = 'won') as won_value
  from ${CLIENTS_TABLE} c`;

function filterSql(filters: ClientFilters, params: unknown[]): string {
  const where: string[] = [];
  if (filters.search) {
    params.push(`%${filters.search}%`);
    where.push(`(c.name ilike $${params.length} or c.company ilike $${params.length} or c.email ilike $${params.length})`);
  }
  if (filters.status) {
    params.push(filters.status);
    where.push(`c.status = $${params.length}`);
  }
  return where.length ? `where ${where.join(" and ")}` : "";
}

export async function listClients(actor: AdminActor, options: ClientQuery): Promise<Paginated<Client>> {
  assertCan(actor, "clients:view");
  const params: unknown[] = [];
  const where = filterSql(options, params);
  const offset = (options.page - 1) * ADMIN_PAGE_SIZE;
  const [rows, count] = await Promise.all([
    query<ClientRow>(`${selectClient} ${where} order by c.created_at desc limit ${ADMIN_PAGE_SIZE} offset ${offset}`, params),
    queryOne<CountRow>(`select count(*)::int as total from ${CLIENTS_TABLE} c ${where}`, params),
  ]);
  return { items: rows.map(toClient), total: count?.total ?? 0, page: options.page, pageSize: ADMIN_PAGE_SIZE };
}

export async function exportClients(actor: AdminActor, filters: ClientFilters): Promise<Client[]> {
  assertCan(actor, "clients:export");
  const params: unknown[] = [];
  const rows = await query<ClientRow>(`${selectClient} ${filterSql(filters, params)} order by c.created_at desc limit ${EXPORT_LIMIT}`, params);
  return rows.map(toClient);
}

export async function countActiveClients(actor: AdminActor): Promise<number> {
  assertCan(actor, "clients:view");
  const row = await queryOne<CountRow>(`select count(*)::int as total from ${CLIENTS_TABLE} where status = 'active'`);
  return row?.total ?? 0;
}
