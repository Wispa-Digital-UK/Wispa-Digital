import "server-only";
import { ADMIN_PAGE_SIZE } from "@/config/admin-nav";
import { leadPriorityLabels, leadStages, OPEN_LEAD_STAGES } from "@/config/crm";
import { query, queryOne, transaction } from "@/lib/db";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { formatDateTime } from "@/lib/utils";
import { CLIENTS_TABLE, LEAD_NOTES_TABLE, LEADS_TABLE, toLead } from "@/models/crm";
import { CONTACT_ENQUIRIES_TABLE, toRecordNote } from "@/models/inbox";
import { USERS_TABLE } from "@/models/system";
import { listRecordActivity, logActivity } from "@/services/activity-log";
import { listEmails } from "@/services/emails";
import { notify } from "@/services/notifications";
import type { AdminActor } from "@/types/auth";
import type { Paginated } from "@/types/content";
import type { CountRow, Queryable } from "@/types/db";
import type { Lead, LeadRow, LeadStage } from "@/types/models/crm";
import { LEAD_STAGES } from "@/types/models/crm";
import type { RecordNoteRow } from "@/types/models/inbox";
import type { LeadBoard, LeadChange, LeadDetail, LeadFilters, LeadListQuery, LeadStats } from "@/types/services";
import type { LeadInput } from "@/types/validations";

const ENTITY = "lead";

/** Cards each board column loads; the rest are a click away in the list view. */
const BOARD_LIMIT = 50;

/** Most rows a CSV export returns. */
const EXPORT_LIMIT = 5000;

const PRIORITY_RANK = `case l.priority when 'urgent' then 0 when 'high' then 1 when 'medium' then 2 else 3 end`;

const leadColumns = `l.*, u.name as assigned_to_name, c.name as client_name, l.next_follow_up < now() as follow_up_overdue,
  (select count(*)::int from ${LEAD_NOTES_TABLE} n where n.lead_id = l.id) as note_count`;

const leadJoins = `from ${LEADS_TABLE} l
  left join ${USERS_TABLE} u on u.id = l.assigned_to
  left join ${CLIENTS_TABLE} c on c.id = l.client_id`;

const selectLead = `select ${leadColumns} ${leadJoins}`;

/** The board's and list's filters as a where clause; values always go in as parameters. */
function filterSql(actor: AdminActor, filters: LeadFilters, params: unknown[]): string {
  const where: string[] = [];
  const add = (value: unknown) => {
    params.push(value);
    return `$${params.length}`;
  };
  if (filters.search) {
    const term = add(`%${filters.search}%`);
    where.push(`(l.name ilike ${term} or l.email ilike ${term} or l.company ilike ${term})`);
  }
  if (filters.assignee === "me") where.push(`l.assigned_to = ${add(actor.userId)}`);
  else if (filters.assignee === "none") where.push("l.assigned_to is null");
  else if (filters.assignee) where.push(`l.assigned_to = ${add(filters.assignee)}`);
  if (filters.source) where.push(`l.source = ${add(filters.source)}`);
  if (filters.priority) where.push(`l.priority = ${add(filters.priority)}`);
  if (filters.from) where.push(`l.created_at >= ${add(filters.from)}::date`);
  if (filters.to) where.push(`l.created_at < ${add(filters.to)}::date + 1`);
  if (filters.stage) where.push(`l.stage = ${add(filters.stage)}`);
  return where.length ? `where ${where.join(" and ")}` : "";
}

const emptyBy = <T>(value: () => T) => Object.fromEntries(LEAD_STAGES.map((stage) => [stage, value()])) as Record<LeadStage, T>;

/** The pipeline board: the first cards of every stage, with each stage's count and value. */
export async function listLeadBoard(actor: AdminActor, filters: LeadFilters): Promise<LeadBoard> {
  assertCan(actor, "leads:view");
  const params: unknown[] = [];
  const where = filterSql(actor, { ...filters, stage: undefined }, params);
  const [rows, totals] = await Promise.all([
    query<LeadRow>(
      `select * from (
         select ${leadColumns}, row_number() over (partition by l.stage order by ${PRIORITY_RANK}, l.updated_at desc) as position
         ${leadJoins} ${where}
       ) ranked where position <= ${BOARD_LIMIT}`,
      params,
    ),
    query<{ stage: LeadStage; total: number; value: string | null }>(
      `select l.stage, count(*)::int as total, sum(l.budget) as value from ${LEADS_TABLE} l ${where} group by l.stage`,
      params,
    ),
  ]);

  const columns = emptyBy<Lead[]>(() => []);
  for (const row of rows) columns[row.stage].push(toLead(row));
  const counts = emptyBy(() => 0);
  const values = emptyBy(() => 0);
  for (const total of totals) {
    counts[total.stage] = total.total;
    values[total.stage] = Number(total.value ?? 0);
  }
  return { columns, counts, values, total: totals.reduce((sum, row) => sum + row.total, 0) };
}

export async function listLeads(actor: AdminActor, options: LeadListQuery): Promise<Paginated<Lead>> {
  assertCan(actor, "leads:view");
  const params: unknown[] = [];
  const where = filterSql(actor, options, params);
  const offset = (options.page - 1) * ADMIN_PAGE_SIZE;
  const [rows, count] = await Promise.all([
    query<LeadRow>(`${selectLead} ${where} order by l.updated_at desc limit ${ADMIN_PAGE_SIZE} offset ${offset}`, params),
    queryOne<CountRow>(`select count(*)::int as total from ${LEADS_TABLE} l ${where}`, params),
  ]);
  return { items: rows.map(toLead), total: count?.total ?? 0, page: options.page, pageSize: ADMIN_PAGE_SIZE };
}

/** Every lead the filters match, newest first, for a CSV download. */
export async function exportLeads(actor: AdminActor, filters: LeadFilters): Promise<Lead[]> {
  assertCan(actor, "leads:export");
  const params: unknown[] = [];
  const where = filterSql(actor, filters, params);
  const rows = await query<LeadRow>(`${selectLead} ${where} order by l.created_at desc limit ${EXPORT_LIMIT}`, params);
  return rows.map(toLead);
}

/** A client's leads, newest first, for its page. */
export async function listClientLeads(actor: AdminActor, clientId: string): Promise<Lead[]> {
  assertCan(actor, "leads:view");
  const rows = await query<LeadRow>(`${selectLead} where l.client_id = $1 order by l.created_at desc`, [clientId]);
  return rows.map(toLead);
}

export async function getLead(actor: AdminActor, id: string): Promise<Lead | null> {
  assertCan(actor, "leads:view");
  const row = await queryOne<LeadRow>(`${selectLead} where l.id = $1`, [id]);
  return row ? toLead(row) : null;
}

/** Everything the lead drawer shows beyond the card: notes, emails and the change history. */
export async function getLeadDetail(actor: AdminActor, id: string): Promise<LeadDetail | null> {
  assertCan(actor, "leads:view");
  const [lead, notes, activity, emails] = await Promise.all([
    getLead(actor, id),
    query<RecordNoteRow>(
      `select n.id, n.author_id, n.body, n.created_at, u.name as author_name
       from ${LEAD_NOTES_TABLE} n left join ${USERS_TABLE} u on u.id = n.author_id
       where n.lead_id = $1 order by n.created_at desc`,
      [id],
    ),
    listRecordActivity(ENTITY, id, 30),
    listEmails(actor, { kind: "lead", id }, 10),
  ]);
  return lead ? { lead, notes: notes.map(toRecordNote), activity, emails } : null;
}

/** Tells someone a lead is theirs now, unless they assigned it to themselves. */
async function notifyAssignee(client: Queryable, actor: AdminActor, leadId: string, assignee: string | null, name: string) {
  if (!assignee) return;
  await notify(
    client,
    { userIds: [assignee], except: actor.userId },
    { type: "lead_assigned", title: `${actor.name} assigned you a lead`, message: name, link: `/admin/leads?open=${leadId}` },
  );
}

export async function createLead(actor: AdminActor, input: LeadInput): Promise<Lead> {
  assertCan(actor, "leads:create");
  return transaction(async (client) => {
    const created = await queryOne<{ id: string }>(
      `insert into ${LEADS_TABLE}
         (name, email, phone, company, budget, source, stage, priority, assigned_to, next_follow_up, details, created_by)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) returning id`,
      [
        input.name,
        input.email,
        input.phone,
        input.company,
        input.budget,
        input.source,
        input.stage,
        input.priority,
        input.assignedTo,
        input.nextFollowUp,
        input.details,
        actor.userId,
      ],
      client,
    );
    if (!created) throw new Error("Insert returned no row");
    await logActivity(client, actor, { action: "create", entityType: ENTITY, entityId: created.id, summary: `Added lead ${input.name}` });
    await notifyAssignee(client, actor, created.id, input.assignedTo, input.name);
    const row = await queryOne<LeadRow>(`${selectLead} where l.id = $1`, [created.id], client);
    if (!row) throw new NotFoundError();
    return toLead(row);
  });
}

export async function updateLead(actor: AdminActor, id: string, input: LeadInput): Promise<void> {
  assertCan(actor, "leads:edit");
  await transaction(async (client) => {
    const before = await queryOne<{ stage: LeadStage; assigned_to: string | null }>(
      `select stage, assigned_to from ${LEADS_TABLE} where id = $1 for update`,
      [id],
      client,
    );
    if (!before) throw new NotFoundError();
    await query(
      `update ${LEADS_TABLE} set name = $2, email = $3, phone = $4, company = $5, budget = $6, source = $7, stage = $8,
         priority = $9, assigned_to = $10, next_follow_up = $11, details = $12,
         stage_changed_at = case when stage = $8 then stage_changed_at else now() end
       where id = $1`,
      [
        id,
        input.name,
        input.email,
        input.phone,
        input.company,
        input.budget,
        input.source,
        input.stage,
        input.priority,
        input.assignedTo,
        input.nextFollowUp,
        input.details,
      ],
      client,
    );
    const moved = before.stage !== input.stage ? ` and moved it to ${leadStages[input.stage].label}` : "";
    await logActivity(client, actor, {
      action: "update",
      entityType: ENTITY,
      entityId: id,
      summary: `Edited lead ${input.name}${moved}`,
      metadata: moved ? { from: before.stage, to: input.stage } : {},
    });
    if (input.assignedTo !== before.assigned_to) await notifyAssignee(client, actor, id, input.assignedTo, input.name);
  });
}

/** One quick change from the board or the drawer: the stage, priority, owner or next follow-up. */
export async function changeLead(actor: AdminActor, id: string, change: LeadChange): Promise<void> {
  assertCan(actor, "leads:edit");
  await transaction(async (client) => {
    const lead = await queryOne<{ name: string; stage: LeadStage }>(`select name, stage from ${LEADS_TABLE} where id = $1 for update`, [id], client);
    if (!lead) throw new NotFoundError();

    if (change.field === "stage") {
      if (lead.stage === change.value) return;
      await query(`update ${LEADS_TABLE} set stage = $2, stage_changed_at = now() where id = $1`, [id, change.value], client);
      await logActivity(client, actor, {
        action: "status",
        entityType: ENTITY,
        entityId: id,
        summary: `Moved ${lead.name} from ${leadStages[lead.stage].label} to ${leadStages[change.value].label}`,
        metadata: { from: lead.stage, to: change.value },
      });
    } else if (change.field === "priority") {
      await query(`update ${LEADS_TABLE} set priority = $2 where id = $1`, [id, change.value], client);
      await logActivity(client, actor, {
        action: "update",
        entityType: ENTITY,
        entityId: id,
        summary: `Set ${lead.name}'s priority to ${leadPriorityLabels[change.value]}`,
      });
    } else if (change.field === "assignedTo") {
      const assignee = change.value
        ? await queryOne<{ name: string }>(`select name from ${USERS_TABLE} where id = $1`, [change.value], client)
        : null;
      if (change.value && !assignee) throw new NotFoundError("That person no longer has an account.");
      await query(`update ${LEADS_TABLE} set assigned_to = $2 where id = $1`, [id, change.value], client);
      await logActivity(client, actor, {
        action: "assign",
        entityType: ENTITY,
        entityId: id,
        summary: assignee ? `Assigned ${lead.name} to ${assignee.name}` : `Unassigned ${lead.name}`,
      });
      await notifyAssignee(client, actor, id, change.value, lead.name);
    } else {
      await query(`update ${LEADS_TABLE} set next_follow_up = $2 where id = $1`, [id, change.value], client);
      await logActivity(client, actor, {
        action: "update",
        entityType: ENTITY,
        entityId: id,
        summary: change.value ? `Set a follow-up with ${lead.name} for ${formatDateTime(change.value)}` : `Cleared the follow-up with ${lead.name}`,
      });
    }
  });
}

export async function addLeadNote(actor: AdminActor, leadId: string, body: string): Promise<void> {
  assertCan(actor, "leads:edit");
  await transaction(async (client) => {
    const lead = await queryOne<{ name: string }>(`select name from ${LEADS_TABLE} where id = $1`, [leadId], client);
    if (!lead) throw new NotFoundError();
    await query(`insert into ${LEAD_NOTES_TABLE} (lead_id, author_id, body) values ($1, $2, $3)`, [leadId, actor.userId, body], client);
    await query(`update ${LEADS_TABLE} set updated_at = now() where id = $1`, [leadId], client);
    await logActivity(client, actor, { action: "note", entityType: ENTITY, entityId: leadId, summary: `Added a note to ${lead.name}` });
  });
}

/** People remove their own notes; admins can remove anyone's. */
export async function deleteLeadNote(actor: AdminActor, noteId: string): Promise<void> {
  assertCan(actor, "leads:edit");
  const row = await queryOne<{ id: string }>(
    `delete from ${LEAD_NOTES_TABLE} where id = $1 and (author_id = $2 or $3) returning id`,
    [noteId, actor.userId, actor.role === "admin"],
  );
  if (!row) throw new NotFoundError("That note no longer exists, or isn't yours to remove.");
}

export async function deleteLead(actor: AdminActor, id: string): Promise<void> {
  assertCan(actor, "leads:delete");
  await transaction(async (client) => {
    const row = await queryOne<{ name: string }>(`delete from ${LEADS_TABLE} where id = $1 returning name`, [id], client);
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, { action: "delete", entityType: ENTITY, entityId: id, summary: `Deleted lead ${row.name}` });
  });
}

/** Makes a client from a lead, links the two and marks the lead won. Returns the client's id. */
export async function convertLeadToClient(actor: AdminActor, id: string): Promise<string> {
  assertCan(actor, "clients:create");
  assertCan(actor, "leads:edit");
  return transaction(async (client) => {
    const lead = await queryOne<{ client_id: string | null }>(`select client_id from ${LEADS_TABLE} where id = $1 for update`, [id], client);
    if (!lead) throw new NotFoundError();
    if (lead.client_id) throw new ConflictError("This lead is already a client.");
    return convertLeadInTransaction(client, actor, id);
  });
}

/**
 * The lead's client inside a running transaction: the one it already became, or a new one made from it (and the
 * lead marked won). Checks the permissions converting needs only when it has to convert.
 */
export async function convertLeadInTransaction(client: Queryable, actor: AdminActor, id: string): Promise<string> {
  const lead = await queryOne<LeadRow>(`select * from ${LEADS_TABLE} where id = $1 for update`, [id], client);
  if (!lead) throw new NotFoundError();
  if (lead.client_id) return lead.client_id;
  assertCan(actor, "clients:create");
  assertCan(actor, "leads:edit");

  const created = await queryOne<{ id: string }>(
    `insert into ${CLIENTS_TABLE} (name, company, email, phone, notes, created_by) values ($1, $2, $3, $4, $5, $6) returning id`,
    [lead.name, lead.company, lead.email, lead.phone, lead.details, actor.userId],
    client,
  );
  if (!created) throw new Error("Insert returned no row");
  await query(
    `update ${LEADS_TABLE} set client_id = $2, stage = 'won', stage_changed_at = case when stage = 'won' then stage_changed_at else now() end
     where id = $1`,
    [id, created.id],
    client,
  );
  const label = lead.company ? `${lead.name} (${lead.company})` : lead.name;
  await logActivity(client, actor, { action: "convert", entityType: ENTITY, entityId: id, summary: `Converted ${label} to a client` });
  await logActivity(client, actor, { action: "create", entityType: "client", entityId: created.id, summary: `Added client ${label} from a lead` });
  return created.id;
}

/** Makes a lead from a contact enquiry, links the two and moves the enquiry to in progress. Returns the lead's id. */
export async function convertEnquiryToLead(actor: AdminActor, enquiryId: string): Promise<string> {
  assertCan(actor, "leads:create");
  assertCan(actor, "enquiries:edit");
  return transaction(async (client) => {
    const enquiry = await queryOne<{
      name: string;
      email: string;
      phone: string | null;
      company: string | null;
      message: string;
      service_label: string | null;
      starting_point: string | null;
      engagement: string | null;
      budget: string | null;
      timing: string | null;
      assigned_to: string | null;
      lead_id: string | null;
    }>(
      `select name, email, phone, company, message, service_label, starting_point, engagement, budget, timing, assigned_to, lead_id
       from ${CONTACT_ENQUIRIES_TABLE} where id = $1 for update`,
      [enquiryId],
      client,
    );
    if (!enquiry) throw new NotFoundError();
    if (enquiry.lead_id) throw new ConflictError("This enquiry is already a lead.");

    const brief = [
      enquiry.starting_point ? `Starting point: ${enquiry.starting_point}${enquiry.engagement ? ` (${enquiry.engagement})` : ""}` : null,
      enquiry.service_label ? `Looking for: ${enquiry.service_label}` : null,
      enquiry.budget ? `Budget: ${enquiry.budget}` : null,
      enquiry.timing ? `Start: ${enquiry.timing}` : null,
    ].filter(Boolean);
    const details = [brief.join("\n"), enquiry.message].filter(Boolean).join("\n\n");
    const assignee = enquiry.assigned_to ?? actor.userId;
    const lead = await queryOne<{ id: string }>(
      `insert into ${LEADS_TABLE} (name, email, phone, company, source, assigned_to, details, enquiry_id, created_by)
       values ($1, $2, $3, $4, 'enquiry', $5, $6, $7, $8) returning id`,
      [enquiry.name, enquiry.email, enquiry.phone, enquiry.company, assignee, details || null, enquiryId, actor.userId],
      client,
    );
    if (!lead) throw new Error("Insert returned no row");
    await query(
      `update ${CONTACT_ENQUIRIES_TABLE}
       set lead_id = $2, status = case when status = 'new' then 'in_progress' else status end,
         status_changed_by = case when status = 'new' then $3::uuid else status_changed_by end,
         status_changed_at = case when status = 'new' then now() else status_changed_at end
       where id = $1`,
      [enquiryId, lead.id, actor.userId],
      client,
    );
    await logActivity(client, actor, { action: "convert", entityType: "contact_enquiry", entityId: enquiryId, summary: `Turned the enquiry from ${enquiry.name} into a lead` });
    await logActivity(client, actor, { action: "create", entityType: ENTITY, entityId: lead.id, summary: `Added lead ${enquiry.name} from an enquiry` });
    await notifyAssignee(client, actor, lead.id, assignee, enquiry.name);
    return lead.id;
  });
}

/** Sales numbers for the dashboard and the sidebar. */
export async function getLeadStats(actor: AdminActor): Promise<LeadStats> {
  assertCan(actor, "leads:view");
  const row = await queryOne<LeadStats & { pipelineValue: string; wonValue: string }>(
    `select
       count(*) filter (where stage = any($1))::int as "open",
       coalesce(sum(budget) filter (where stage = any($1)), 0) as "pipelineValue",
       count(*) filter (where stage = 'new')::int as "fresh",
       count(*) filter (where stage = 'won' and stage_changed_at >= date_trunc('month', now()))::int as "wonThisMonth",
       coalesce(sum(budget) filter (where stage = 'won' and stage_changed_at >= date_trunc('month', now())), 0) as "wonValue",
       count(*) filter (where stage = any($1) and next_follow_up < date_trunc('day', now()) + interval '1 day')::int as "followUpsDue",
       count(*) filter (where stage = any($1) and assigned_to = $2)::int as "mine"
     from ${LEADS_TABLE}`,
    [OPEN_LEAD_STAGES, actor.userId],
  );
  return {
    open: row?.open ?? 0,
    pipelineValue: Number(row?.pipelineValue ?? 0),
    fresh: row?.fresh ?? 0,
    wonThisMonth: row?.wonThisMonth ?? 0,
    wonValue: Number(row?.wonValue ?? 0),
    followUpsDue: row?.followUpsDue ?? 0,
    mine: row?.mine ?? 0,
  };
}
