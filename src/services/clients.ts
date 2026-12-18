import "server-only";
import { CRITICAL_OVERDUE_DAYS } from "@/config/billing";
import { ADMIN_PAGE_SIZE } from "@/config/admin-nav";
import { query, queryOne, transaction } from "@/lib/db";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertCan, can } from "@/lib/permissions";
import { INVOICES_TABLE, PAYMENTS_TABLE } from "@/models/billing";
import { CLIENT_CONTACTS_TABLE, CLIENT_NOTES_TABLE, CLIENTS_TABLE, LEADS_TABLE, toClient, toClientContact } from "@/models/crm";
import { toRecordNote } from "@/models/inbox";
import { USERS_TABLE } from "@/models/system";
import { listRecordActivity, logActivity } from "@/services/activity-log";
import { listInvoices } from "@/services/invoices";
import { listClientLeads } from "@/services/leads";
import { listProposals } from "@/services/proposals";
import type { AdminActor } from "@/types/auth";
import type { Paginated } from "@/types/content";
import type { CountRow, Queryable } from "@/types/db";
import type { Client, ClientContactRow, ClientRow } from "@/types/models/crm";
import type { RecordNoteRow } from "@/types/models/inbox";
import type { ClientDetail, ClientFilters, ClientQuery, EntityOption } from "@/types/services";
import type { ClientContactInput, ClientInput } from "@/types/validations";

const ENTITY = "client";

/** Most rows a CSV export returns. */
const EXPORT_LIMIT = 5000;

/** Invoices a client page lists; older ones are on the invoices page. */
const DETAIL_LIMIT = 50;

const unpaid = (days: number) =>
  `exists (select 1 from ${INVOICES_TABLE} i where i.client_id = c.id and i.status = 'sent' and i.due_date < current_date - ${days})`;

const selectClient = `
  select c.*,
    (select count(*)::int from ${LEADS_TABLE} l where l.client_id = c.id) as lead_count,
    (select sum(l.budget) from ${LEADS_TABLE} l where l.client_id = c.id and l.stage = 'won') as won_value,
    (select sum(p.amount) from ${PAYMENTS_TABLE} p join ${INVOICES_TABLE} i on i.id = p.invoice_id where i.client_id = c.id) as revenue,
    (select sum(i.total - i.amount_paid) from ${INVOICES_TABLE} i where i.client_id = c.id and i.status = 'sent') as outstanding,
    case when ${unpaid(CRITICAL_OVERDUE_DAYS)} then 'critical' when ${unpaid(0)} then 'at_risk' else 'good' end as health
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

/** Clients for the invoice form's picker: active ones first, then by name. */
export async function listClientOptions(actor: AdminActor): Promise<EntityOption[]> {
  assertCan(actor, "clients:view");
  return query<EntityOption>(
    `select id, case when company is null then name else name || ' · ' || company end as label
     from ${CLIENTS_TABLE} order by status = 'active' desc, name`,
  );
}

export async function getClient(actor: AdminActor, id: string): Promise<Client | null> {
  assertCan(actor, "clients:view");
  const row = await queryOne<ClientRow>(`${selectClient} where c.id = $1`, [id]);
  return row ? toClient(row) : null;
}

/** A client's page: contacts, notes, leads, proposals, invoices and history. Sections the actor can't see stay empty. */
export async function getClientDetail(actor: AdminActor, id: string): Promise<ClientDetail | null> {
  const none = { items: [], total: 0, page: 1, pageSize: DETAIL_LIMIT };
  const [client, contacts, notes, leads, proposals, invoices, activity] = await Promise.all([
    getClient(actor, id),
    query<ClientContactRow>(`select * from ${CLIENT_CONTACTS_TABLE} where client_id = $1 order by is_primary desc, created_at`, [id]),
    query<RecordNoteRow>(
      `select n.id, n.author_id, n.body, n.created_at, u.name as author_name
       from ${CLIENT_NOTES_TABLE} n left join ${USERS_TABLE} u on u.id = n.author_id
       where n.client_id = $1 order by n.created_at desc`,
      [id],
    ),
    can(actor, "leads:view") ? listClientLeads(actor, id) : [],
    can(actor, "proposals:view") ? listProposals(actor, { clientId: id, page: 1 }, DETAIL_LIMIT) : none,
    can(actor, "invoices:view") ? listInvoices(actor, { clientId: id, page: 1 }, DETAIL_LIMIT) : none,
    listRecordActivity(ENTITY, id, 30),
  ]);
  if (!client) return null;
  return {
    client,
    contacts: contacts.map(toClientContact),
    notes: notes.map(toRecordNote),
    leads,
    proposals: proposals.items,
    invoices: invoices.items,
    activity,
  };
}

const label = (input: { name: string; company: string | null }) => (input.company ? `${input.name} (${input.company})` : input.name);

export async function createClient(actor: AdminActor, input: ClientInput): Promise<string> {
  assertCan(actor, "clients:create");
  return transaction(async (client) => {
    const row = await queryOne<{ id: string }>(
      `insert into ${CLIENTS_TABLE} (name, company, email, phone, website, address, status, notes, created_by)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9) returning id`,
      [input.name, input.company, input.email, input.phone, input.website, input.address, input.status, input.notes, actor.userId],
      client,
    );
    if (!row) throw new Error("Insert returned no row");
    await logActivity(client, actor, { action: "create", entityType: ENTITY, entityId: row.id, summary: `Added client ${label(input)}` });
    return row.id;
  });
}

export async function updateClient(actor: AdminActor, id: string, input: ClientInput): Promise<void> {
  assertCan(actor, "clients:edit");
  await transaction(async (client) => {
    const before = await queryOne<{ status: string }>(`select status from ${CLIENTS_TABLE} where id = $1 for update`, [id], client);
    if (!before) throw new NotFoundError();
    await query(
      `update ${CLIENTS_TABLE} set name = $2, company = $3, email = $4, phone = $5, website = $6, address = $7, status = $8, notes = $9
       where id = $1`,
      [id, input.name, input.company, input.email, input.phone, input.website, input.address, input.status, input.notes],
      client,
    );
    const moved = before.status !== input.status ? ` and marked it ${input.status}` : "";
    await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: id, summary: `Edited client ${label(input)}${moved}` });
  });
}

/** Clients with invoices are kept for the accounts: mark them inactive instead. */
export async function deleteClient(actor: AdminActor, id: string): Promise<void> {
  assertCan(actor, "clients:delete");
  await transaction(async (client) => {
    const invoices = await queryOne<CountRow>(`select count(*)::int as total from ${INVOICES_TABLE} where client_id = $1`, [id], client);
    if (invoices?.total) {
      throw new ConflictError("This client has invoices, which are kept for your accounts. Mark the client inactive instead.");
    }
    const row = await queryOne<{ name: string; company: string | null }>(
      `delete from ${CLIENTS_TABLE} where id = $1 returning name, company`,
      [id],
      client,
    );
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, { action: "delete", entityType: ENTITY, entityId: id, summary: `Deleted client ${label(row)}` });
  });
}

async function clientName(id: string, client: Queryable): Promise<string> {
  const row = await queryOne<{ name: string }>(`select name from ${CLIENTS_TABLE} where id = $1`, [id], client);
  if (!row) throw new NotFoundError();
  return row.name;
}

export async function addClientNote(actor: AdminActor, clientId: string, body: string): Promise<void> {
  assertCan(actor, "clients:edit");
  await transaction(async (client) => {
    const name = await clientName(clientId, client);
    await query(`insert into ${CLIENT_NOTES_TABLE} (client_id, author_id, body) values ($1, $2, $3)`, [clientId, actor.userId, body], client);
    await logActivity(client, actor, { action: "note", entityType: ENTITY, entityId: clientId, summary: `Added a note to ${name}` });
  });
}

/** People remove their own notes; admins can remove anyone's. */
export async function deleteClientNote(actor: AdminActor, noteId: string): Promise<void> {
  assertCan(actor, "clients:edit");
  const row = await queryOne<{ id: string }>(
    `delete from ${CLIENT_NOTES_TABLE} where id = $1 and (author_id = $2 or $3) returning id`,
    [noteId, actor.userId, actor.role === "admin"],
  );
  if (!row) throw new NotFoundError("That note no longer exists, or isn't yours to remove.");
}

/** Adds a person at the client. A new primary contact takes over from the old one. */
export async function addClientContact(actor: AdminActor, clientId: string, input: ClientContactInput): Promise<void> {
  assertCan(actor, "clients:edit");
  await transaction(async (client) => {
    const name = await clientName(clientId, client);
    const existing = await queryOne<CountRow>(`select count(*)::int as total from ${CLIENT_CONTACTS_TABLE} where client_id = $1`, [clientId], client);
    // The first contact is the primary one whether or not it was ticked.
    const primary = input.isPrimary || !existing?.total;
    if (primary) await query(`update ${CLIENT_CONTACTS_TABLE} set is_primary = false where client_id = $1`, [clientId], client);
    await query(
      `insert into ${CLIENT_CONTACTS_TABLE} (client_id, name, role, email, phone, is_primary) values ($1, $2, $3, $4, $5, $6)`,
      [clientId, input.name, input.role, input.email, input.phone, primary],
      client,
    );
    await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: clientId, summary: `Added ${input.name} as a contact at ${name}` });
  });
}

export async function makePrimaryContact(actor: AdminActor, contactId: string): Promise<void> {
  assertCan(actor, "clients:edit");
  await transaction(async (client) => {
    const contact = await queryOne<{ client_id: string; name: string }>(
      `select client_id, name from ${CLIENT_CONTACTS_TABLE} where id = $1`,
      [contactId],
      client,
    );
    if (!contact) throw new NotFoundError();
    await query(`update ${CLIENT_CONTACTS_TABLE} set is_primary = (id = $2) where client_id = $1`, [contact.client_id, contactId], client);
    await logActivity(client, actor, {
      action: "update",
      entityType: ENTITY,
      entityId: contact.client_id,
      summary: `Made ${contact.name} the main contact`,
    });
  });
}

export async function deleteClientContact(actor: AdminActor, contactId: string): Promise<void> {
  assertCan(actor, "clients:edit");
  await transaction(async (client) => {
    const row = await queryOne<{ client_id: string; name: string }>(
      `delete from ${CLIENT_CONTACTS_TABLE} where id = $1 returning client_id, name`,
      [contactId],
      client,
    );
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: row.client_id, summary: `Removed contact ${row.name}` });
  });
}
