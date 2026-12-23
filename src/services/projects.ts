import "server-only";
import { ADMIN_PAGE_SIZE } from "@/config/admin-nav";
import { projectStatusLabels } from "@/config/portal";
import { query, queryOne, transaction } from "@/lib/db";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertCan, can } from "@/lib/permissions";
import { privateBucket, removeObjects } from "@/lib/storage";
import { CLIENT_CONTACTS_TABLE, CLIENTS_TABLE } from "@/models/crm";
import {
  CLIENT_DOCUMENTS_TABLE,
  DELIVERABLE_REQUESTS_TABLE,
  DELIVERABLES_TABLE,
  MESSAGE_READS_TABLE,
  MESSAGE_THREADS_TABLE,
  MESSAGES_TABLE,
  MILESTONES_TABLE,
  PROJECTS_TABLE,
  STAFF_UNREAD_SQL,
} from "@/models/portal";
import { MEETINGS_TABLE, PROJECT_CONTACTS_TABLE, PROJECT_HEALTH_SQL, TASKS_TABLE, toProject, toProjectSummary } from "@/models/projects";
import { TEAM_REQUESTS_TABLE } from "@/models/team-requests";
import { logActivity } from "@/services/activity-log";
import { DEADLINE_DAYS } from "@/services/dashboard";
import { convertLeadInTransaction } from "@/services/leads";
import type { AdminActor } from "@/types/auth";
import type { Paginated } from "@/types/content";
import type { CountRow, Queryable } from "@/types/db";
import { PROJECT_STATUSES, type ProjectStatus } from "@/types/models/portal";
import type { Project, ProjectAttention, ProjectCounts, ProjectRow, ProjectSummary, ProjectSummaryRow } from "@/types/models/projects";
import type { EntityOption } from "@/types/services";
import type { ProjectFilters, ProjectInput } from "@/types/validations";
import type { ProjectStart } from "@/types/services";

/*
 * Projects from the team's side: every one belongs to a client, and the workspace runs it. Unlike the portal's
 * queries these read budget and internal notes, so they only ever serve admin pages.
 */

const ENTITY = "project";

/** `extra` adds columns; the list passes the staff member's unread count, which reads their id as $1. */
const selectProject = (extra = "") => `
  select p.*, p.start_date::text as start_date, p.due_date::text as due_date, c.name as client_name,
    (select count(*)::int from ${TASKS_TABLE} t where t.project_id = p.id and t.status <> 'done') as open_tasks,
    (select count(*)::int from ${TASKS_TABLE} t where t.project_id = p.id and t.status <> 'done' and t.due_date < current_date) as overdue_tasks,
    ${PROJECT_HEALTH_SQL} as health${extra}
  from ${PROJECTS_TABLE} p
  join ${CLIENTS_TABLE} c on c.id = p.client_id`;

const UNREAD_THREADS_COLUMN = `,
    (select count(*)::int from ${MESSAGE_THREADS_TABLE} t where t.project_id = p.id and (${STAFF_UNREAD_SQL}) > 0) as unread_threads`;

const RUNNING = `p.status in ('planning', 'active')`;

/** What each attention filter keeps; the same rules the dashboard's priorities count by. */
const ATTENTION_SQL: Record<ProjectAttention, string> = {
  reply: `exists (select 1 from ${MESSAGE_THREADS_TABLE} t where t.project_id = p.id and (
    select m.author_type from ${MESSAGES_TABLE} m where m.thread_id = t.id and not m.internal order by m.created_at desc limit 1) = 'client')`,
  changes: `exists (select 1 from ${DELIVERABLES_TABLE} d where d.project_id = p.id and d.status = 'changes_requested')`,
  approval: `exists (select 1 from ${DELIVERABLES_TABLE} d where d.project_id = p.id and d.status = 'awaiting_approval')`,
  late: `${RUNNING} and p.due_date < current_date`,
  due: `${RUNNING} and p.due_date >= current_date and p.due_date < current_date + ${DEADLINE_DAYS}`,
};

/** Running projects first, soonest due first. */
const ORDER = `order by case when p.status in ('planning', 'active') then 0 when p.status = 'on_hold' then 1 else 2 end, p.due_date nulls last, p.created_at desc`;

function filterSql(filters: Omit<ProjectFilters, "status"> & { status?: ProjectStatus }, params: unknown[]): string {
  const where: string[] = [];
  const add = (value: unknown) => {
    params.push(value);
    return `$${params.length}`;
  };
  if (filters.q) {
    const term = add(`%${filters.q}%`);
    where.push(`(p.name ilike ${term} or c.name ilike ${term} or c.company ilike ${term})`);
  }
  if (filters.client) where.push(`p.client_id = ${add(filters.client)}`);
  if (filters.status) where.push(`p.status = ${add(filters.status)}`);
  if (filters.attention) where.push(ATTENTION_SQL[filters.attention]);
  return where.length ? `where ${where.join(" and ")}` : "";
}

export async function listProjects(actor: AdminActor, filters: ProjectFilters, page: number, pageSize = ADMIN_PAGE_SIZE): Promise<Paginated<Project>> {
  assertCan(actor, "projects:view");
  // The unread count reads the staff member's id as $1, so the filters start at $2; the count has its own numbering.
  const params: unknown[] = [actor.userId];
  const countParams: unknown[] = [];
  const unread = can(actor, "messages:view") ? UNREAD_THREADS_COLUMN : "";
  const [rows, count] = await Promise.all([
    query<ProjectRow>(`${selectProject(unread)} ${filterSql(filters, params)} ${ORDER} limit ${pageSize} offset ${(page - 1) * pageSize}`, params),
    queryOne<CountRow>(`select count(*)::int as total from ${PROJECTS_TABLE} p join ${CLIENTS_TABLE} c on c.id = p.client_id ${filterSql(filters, countParams)}`, countParams),
  ]);
  return { items: rows.map(toProject), total: count?.total ?? 0, page, pageSize };
}

/** How many projects have each status, for the list's tabs (the search and client filter still apply). */
export async function countProjects(actor: AdminActor, filters: ProjectFilters): Promise<ProjectCounts> {
  assertCan(actor, "projects:view");
  const params: unknown[] = [];
  const where = filterSql({ ...filters, status: undefined }, params);
  const rows = await query<{ status: ProjectStatus; total: number }>(
    `select p.status, count(*)::int as total from ${PROJECTS_TABLE} p join ${CLIENTS_TABLE} c on c.id = p.client_id ${where} group by p.status`,
    params,
  );
  const counts = Object.fromEntries([["all", 0], ...PROJECT_STATUSES.map((status) => [status, 0])]) as ProjectCounts;
  for (const row of rows) {
    counts[row.status] = row.total;
    counts.all += row.total;
  }
  return counts;
}

/** Projects to pick from, running ones first, labelled with their client. */
export async function listProjectOptions(actor: AdminActor, clientId?: string): Promise<EntityOption[]> {
  assertCan(actor, "projects:view");
  const rows = await query<{ id: string; name: string; client_name: string }>(
    `select p.id, p.name, c.name as client_name from ${PROJECTS_TABLE} p join ${CLIENTS_TABLE} c on c.id = p.client_id
     ${clientId ? "where p.client_id = $1" : ""} ${ORDER}`,
    clientId ? [clientId] : [],
  );
  return rows.map((row) => ({ id: row.id, label: clientId ? row.name : `${row.name} · ${row.client_name}` }));
}

export async function getProject(actor: AdminActor, id: string): Promise<Project | null> {
  assertCan(actor, "projects:view");
  const row = await queryOne<ProjectRow>(`${selectProject()} where p.id = $1`, [id]);
  return row ? toProject(row) : null;
}

/**
 * The workspace's figures in one query: tasks, milestones and the next one due, money owed, deliverables waiting,
 * meetings coming up, conversations with client messages this person hasn't read, contacts and files, and who project
 * emails go to (the main contact with an email, else the client's own).
 */
export async function getProjectSummary(actor: AdminActor, id: string): Promise<ProjectSummary> {
  assertCan(actor, "projects:view");
  const row = await queryOne<ProjectSummaryRow>(
    `select
       (select count(*)::int from ${TASKS_TABLE} where project_id = $1 and status <> 'done') as open_tasks,
       (select count(*)::int from ${TASKS_TABLE} where project_id = $1 and status <> 'done' and due_date < current_date) as overdue_tasks,
       (select count(*)::int from ${MILESTONES_TABLE} where project_id = $1) as milestones,
       (select count(*)::int from ${MILESTONES_TABLE} where project_id = $1 and completed_at is not null) as milestones_done,
       nm.title as next_milestone, nm.due_date::text as next_milestone_due,
       (select count(*)::int from ${DELIVERABLES_TABLE} where project_id = $1 and status = 'awaiting_approval') as awaiting_approval,
       (select count(*)::int from ${DELIVERABLES_TABLE} where project_id = $1 and status = 'changes_requested') as changes_requested,
       (select count(*)::int from ${MEETINGS_TABLE} where project_id = $1 and status = 'scheduled' and ends_at > now()) as upcoming_meetings,
       (select count(*)::int from ${MESSAGE_THREADS_TABLE} t where t.project_id = $1 and exists (
         select 1 from ${MESSAGES_TABLE} m where m.thread_id = t.id and m.author_type = 'client'
           and m.created_at > coalesce((select r.read_at from ${MESSAGE_READS_TABLE} r where r.thread_id = t.id and r.user_id = $2), '-infinity'))) as unread_threads,
       (select count(*)::int from ${MESSAGE_THREADS_TABLE} t where t.project_id = $1 and (
         select m.author_type from ${MESSAGES_TABLE} m where m.thread_id = t.id and not m.internal order by m.created_at desc limit 1) = 'client') as awaiting_reply,
       (select count(*)::int from ${TEAM_REQUESTS_TABLE} r where r.client_id = p.client_id and r.status = 'pending') as team_requests,
       (select count(*)::int from ${PROJECT_CONTACTS_TABLE} where project_id = $1) as contacts,
       (select count(*)::int from ${DELIVERABLES_TABLE} where project_id = $1)
         + (select count(*)::int from ${CLIENT_DOCUMENTS_TABLE} where project_id = $1) as files,
       main.id as contact_id, coalesce(main.name, c.name) as recipient_name, coalesce(main.email, c.email) as recipient_email
     from ${PROJECTS_TABLE} p
     join ${CLIENTS_TABLE} c on c.id = p.client_id
     left join lateral (
       select title, due_date from ${MILESTONES_TABLE} where project_id = $1 and completed_at is null order by due_date nulls last, position limit 1
     ) nm on true
     left join lateral (
       select cc.id, cc.name, cc.email from ${PROJECT_CONTACTS_TABLE} pc join ${CLIENT_CONTACTS_TABLE} cc on cc.id = pc.contact_id
       where pc.project_id = $1 and pc.is_main and cc.email is not null
     ) main on true
     where p.id = $1`,
    [id, actor.userId],
  );
  if (!row) throw new NotFoundError();
  return toProjectSummary(row);
}

/** The client's name, checked to exist: a project can't be filed under a client that isn't there. */
async function clientName(client: Queryable, clientId: string): Promise<string> {
  const row = await queryOne<{ name: string }>(`select name from ${CLIENTS_TABLE} where id = $1`, [clientId], client);
  if (!row) throw new NotFoundError("That client no longer exists.");
  return row.name;
}

async function insertProject(client: Queryable, actor: AdminActor, input: ProjectInput): Promise<string> {
  const owner = await clientName(client, input.clientId);
  const row = await queryOne<{ id: string }>(
    `insert into ${PROJECTS_TABLE} (client_id, name, summary, status, progress, start_date, due_date, budget, internal_notes, client_visible, created_by)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) returning id`,
    [
      input.clientId,
      input.name,
      input.summary,
      input.status,
      input.progress,
      input.startDate,
      input.dueDate,
      input.budget,
      input.internalNotes,
      input.clientVisible,
      actor.userId,
    ],
    client,
  );
  if (!row) throw new Error("Insert returned no row");
  await logActivity(client, actor, { action: "create", entityType: ENTITY, entityId: row.id, projectId: row.id, summary: `Started project ${input.name} for ${owner}` });
  await logActivity(client, actor, { action: "update", entityType: "client", entityId: input.clientId, summary: `Started project ${input.name}` });
  return row.id;
}

export async function createProject(actor: AdminActor, input: ProjectInput): Promise<string> {
  assertCan(actor, "projects:create");
  return transaction((client) => insertProject(client, actor, input));
}

/**
 * Starts a project in one click, from a client or from a lead (which becomes a client first). It opens in
 * planning, named after them ("Acme project", then "Acme project 2"…), and shown in the client's portal unless the
 * team switched that off, so meetings, messages and files reach the client from the start. Returns its id.
 */
export async function startProject(actor: AdminActor, from: ProjectStart, clientVisible = true): Promise<string> {
  assertCan(actor, "projects:create");
  return transaction(async (client) => {
    const clientId = "clientId" in from ? from.clientId : await convertLeadInTransaction(client, actor, from.leadId);
    const owner = await queryOne<{ label: string; projects: number }>(
      `select coalesce(c.company, c.name) as label, (select count(*)::int from ${PROJECTS_TABLE} p where p.client_id = c.id) as projects
       from ${CLIENTS_TABLE} c where c.id = $1 for update`,
      [clientId],
      client,
    );
    if (!owner) throw new NotFoundError("That client no longer exists.");
    const name = `${owner.label} project${owner.projects ? ` ${owner.projects + 1}` : ""}`.slice(0, 160);
    return insertProject(client, actor, {
      clientId,
      name,
      summary: null,
      status: "planning",
      progress: 0,
      startDate: new Date().toISOString().slice(0, 10),
      dueDate: null,
      budget: null,
      internalNotes: null,
      clientVisible,
    });
  });
}

/** Shows a project in the client's portal, or hides it: hidden, its meetings, messages and files stay with the team. */
export async function setProjectVisibility(actor: AdminActor, id: string, visible: boolean): Promise<void> {
  assertCan(actor, "projects:edit");
  await transaction(async (client) => {
    const row = await queryOne<{ name: string }>(
      `update ${PROJECTS_TABLE} set client_visible = $2 where id = $1 and client_visible <> $2 returning name`,
      [id, visible],
      client,
    );
    if (!row) return;
    const summary = visible ? `Showed ${row.name} in the client’s portal` : `Hid ${row.name} from the client`;
    await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: id, projectId: id, summary });
  });
}

/** Moves a planned project to in progress once work starts on it (a task picked up, a milestone done). */
export async function startIfPlanned(client: Queryable, actor: AdminActor, projectId: string, reason: string): Promise<void> {
  const row = await queryOne<{ name: string }>(`update ${PROJECTS_TABLE} set status = 'active' where id = $1 and status = 'planning' returning name`, [projectId], client);
  if (row) await logActivity(client, actor, { action: "status", entityType: ENTITY, entityId: projectId, projectId, summary: `Moved ${row.name} to In progress: ${reason}` });
}

export async function updateProject(actor: AdminActor, id: string, input: ProjectInput): Promise<void> {
  assertCan(actor, "projects:edit");
  await transaction(async (client) => {
    await clientName(client, input.clientId);
    const before = await queryOne<{ status: ProjectStatus; client_id: string }>(`select status, client_id from ${PROJECTS_TABLE} where id = $1 for update`, [id], client);
    if (!before) throw new NotFoundError();
    // Its files, contacts, invoices and portal access all belong to the client, so a project never changes hands.
    if (before.client_id !== input.clientId) throw new ConflictError("A project stays with its client. Start a new project for the other client.", "clientId");
    await query(
      `update ${PROJECTS_TABLE} set client_id = $2, name = $3, summary = $4, status = $5, progress = $6, start_date = $7, due_date = $8,
         budget = $9, internal_notes = $10, client_visible = $11
       where id = $1`,
      [id, input.clientId, input.name, input.summary, input.status, input.progress, input.startDate, input.dueDate, input.budget, input.internalNotes, input.clientVisible],
      client,
    );
    const moved = before.status !== input.status;
    await logActivity(client, actor, {
      action: moved ? "status" : "update",
      entityType: ENTITY,
      entityId: id,
      projectId: id,
      summary: moved ? `Moved ${input.name} to ${projectStatusLabels[input.status]}` : `Edited project ${input.name}`,
    });
  });
}

/**
 * Removes a project with its tasks, milestones, meetings and deliverables, and once that's saved the deliverables'
 * files, with any the client attached to their answers. Documents, invoices and proposals stay with the client, unlinked.
 */
export async function deleteProject(actor: AdminActor, id: string): Promise<void> {
  assertCan(actor, "projects:delete");
  const files = await transaction(async (client) => {
    const paths = await query<{ file_path: string }>(
      `select file_path from (
         select d.file_path from ${DELIVERABLES_TABLE} d where d.project_id = $1
         union all select d.client_file_path from ${DELIVERABLES_TABLE} d where d.project_id = $1
         union all select r.file_path from ${DELIVERABLE_REQUESTS_TABLE} r join ${DELIVERABLES_TABLE} d on d.id = r.deliverable_id where d.project_id = $1
       ) files where file_path is not null`,
      [id],
      client,
    );
    const row = await queryOne<{ name: string; client_id: string }>(`delete from ${PROJECTS_TABLE} where id = $1 returning name, client_id`, [id], client);
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, { action: "delete", entityType: ENTITY, entityId: id, projectId: id, summary: `Deleted project ${row.name}` });
    await logActivity(client, actor, { action: "update", entityType: "client", entityId: row.client_id, summary: `Deleted project ${row.name}` });
    return paths.map((path) => path.file_path);
  });
  if (files.length) await removeObjects(privateBucket(), files).catch((error) => console.error("[projects] could not remove deliverable files", error));
}
