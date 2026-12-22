import "server-only";
import { ADMIN_PAGE_SIZE } from "@/config/admin-nav";
import { taskStatusLabels } from "@/config/projects";
import { query, queryOne, transaction } from "@/lib/db";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { projectTabHref } from "@/lib/projects";
import { CLIENTS_TABLE } from "@/models/crm";
import { MILESTONES_TABLE, PROJECTS_TABLE } from "@/models/portal";
import { TASKS_TABLE, toTask } from "@/models/projects";
import { USERS_TABLE } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import { notify } from "@/services/notifications";
import { startIfPlanned } from "@/services/projects";
import type { AdminActor } from "@/types/auth";
import type { Paginated } from "@/types/content";
import type { CountRow, Queryable } from "@/types/db";
import { TASK_STATUSES, type Task, type TaskBoard, type TaskRow, type TaskStatus } from "@/types/models/projects";
import type { TaskFilters, TaskInput } from "@/types/validations";

/** The team's work on projects. Tasks never reach the portal. */

const ENTITY = "task";

const selectTask = `
  select t.*, t.due_date::text as due_date, p.name as project_name, c.name as client_name, m.title as milestone_title, u.name as assignee_name,
    (t.status <> 'done' and t.due_date < current_date) as overdue
  from ${TASKS_TABLE} t
  join ${PROJECTS_TABLE} p on p.id = t.project_id
  join ${CLIENTS_TABLE} c on c.id = p.client_id
  left join ${MILESTONES_TABLE} m on m.id = t.milestone_id
  left join ${USERS_TABLE} u on u.id = t.assignee_id`;

function filterSql(actor: AdminActor, filters: TaskFilters, params: unknown[]): string[] {
  const where: string[] = [];
  const add = (value: unknown) => {
    params.push(value);
    return `$${params.length}`;
  };
  if (filters.assignee === "me") where.push(`t.assignee_id = ${add(actor.userId)}`);
  else if (filters.assignee) where.push(`t.assignee_id = ${add(filters.assignee)}`);
  if (filters.priority) where.push(`t.priority = ${add(filters.priority)}`);
  if (filters.overdue) where.push(`t.status <> 'done' and t.due_date < current_date`);
  if (filters.project) where.push(`t.project_id = ${add(filters.project)}`);
  return where;
}

const emptyBoard = (): TaskBoard => Object.fromEntries(TASK_STATUSES.map((status) => [status, []])) as unknown as TaskBoard;

/** A project's tasks by column, each in its board order. */
export async function listProjectTasks(actor: AdminActor, projectId: string, filters: TaskFilters): Promise<TaskBoard> {
  assertCan(actor, "tasks:view");
  const params: unknown[] = [projectId];
  const where = ["t.project_id = $1", ...filterSql(actor, { ...filters, project: undefined }, params)];
  const rows = await query<TaskRow>(`${selectTask} where ${where.join(" and ")} order by t.position, t.created_at`, params);
  const board = emptyBoard();
  for (const row of rows) board[row.status].push(toTask(row));
  return board;
}

/** Tasks across every project, open ones by due date (or done ones, latest first), for the Tasks tab. */
export async function listTasks(actor: AdminActor, filters: TaskFilters, done: boolean, page: number, pageSize = ADMIN_PAGE_SIZE): Promise<Paginated<Task>> {
  assertCan(actor, "tasks:view");
  const params: unknown[] = [];
  const where = [done ? "t.status = 'done'" : "t.status <> 'done'", ...filterSql(actor, filters, params)];
  const order = done ? "t.completed_at desc nulls last" : "t.due_date nulls last, case t.priority when 'urgent' then 0 when 'high' then 1 when 'medium' then 2 else 3 end, t.created_at";
  const [rows, count] = await Promise.all([
    query<TaskRow>(`${selectTask} where ${where.join(" and ")} order by ${order} limit ${pageSize} offset ${(page - 1) * pageSize}`, params),
    queryOne<CountRow>(`select count(*)::int as total from ${TASKS_TABLE} t where ${where.join(" and ")}`, params),
  ]);
  return { items: rows.map(toTask), total: count?.total ?? 0, page, pageSize };
}

/** The project's name, checked to exist; and, when given, that the milestone is one of its own. */
async function projectFor(client: Queryable, projectId: string, milestoneId: string | null = null): Promise<string> {
  const row = await queryOne<{ name: string; milestone_ok: boolean }>(
    `select name, ($2::uuid is null or exists (select 1 from ${MILESTONES_TABLE} where id = $2 and project_id = $1)) as milestone_ok
     from ${PROJECTS_TABLE} where id = $1`,
    [projectId, milestoneId],
    client,
  );
  if (!row) throw new NotFoundError("That project no longer exists.");
  if (!row.milestone_ok) throw new ConflictError("Pick one of this project’s milestones.", "milestoneId");
  return row.name;
}

/** The end of a column, so a new or moved card lands at the bottom. */
async function endOf(client: Queryable, projectId: string, status: TaskStatus): Promise<number> {
  const row = await queryOne<{ next: number }>(
    `select coalesce(max(position), 0) + 1 as next from ${TASKS_TABLE} where project_id = $1 and status = $2`,
    [projectId, status],
    client,
  );
  return row?.next ?? 1;
}

/** Tells someone a task is now theirs, unless they gave it to themselves. */
async function tellAssignee(client: Queryable, actor: AdminActor, assigneeId: string | null, task: { id: string; title: string; projectId: string; projectName: string }) {
  if (!assigneeId || assigneeId === actor.userId) return;
  await notify(
    client,
    { userIds: [assigneeId] },
    { type: "task", title: `${actor.name} gave you a task`, message: `${task.title} · ${task.projectName}`, link: projectTabHref(task.projectId, "board", { task: task.id }) },
  );
}

export async function createTask(actor: AdminActor, projectId: string, input: TaskInput): Promise<string> {
  assertCan(actor, "tasks:create");
  return transaction(async (client) => {
    const projectName = await projectFor(client, projectId, input.milestoneId);
    const row = await queryOne<{ id: string }>(
      `insert into ${TASKS_TABLE}
         (project_id, milestone_id, title, description, status, priority, assignee_id, due_date, labels, checklist, position, completed_at, created_by)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, case when $5 = 'done' then now() end, $12) returning id`,
      [
        projectId,
        input.milestoneId,
        input.title,
        input.description,
        input.status,
        input.priority,
        input.assigneeId,
        input.dueDate,
        input.labels,
        JSON.stringify(input.checklist),
        await endOf(client, projectId, input.status),
        actor.userId,
      ],
      client,
    );
    if (!row) throw new Error("Insert returned no row");
    await logActivity(client, actor, { action: "create", entityType: ENTITY, entityId: row.id, projectId, summary: `Added task “${input.title}”` });
    await tellAssignee(client, actor, input.assigneeId, { id: row.id, title: input.title, projectId, projectName });
    return row.id;
  });
}

/** The board's quick add: just a title, at the bottom of a column. */
export async function quickAddTask(actor: AdminActor, projectId: string, title: string, status: TaskStatus): Promise<void> {
  await createTask(actor, projectId, { title, status, priority: "medium", description: null, assigneeId: null, milestoneId: null, dueDate: null, labels: [], checklist: [] });
}

export async function updateTask(actor: AdminActor, id: string, input: TaskInput): Promise<void> {
  assertCan(actor, "tasks:edit");
  await transaction(async (client) => {
    const before = await queryOne<{ project_id: string; status: TaskStatus; assignee_id: string | null }>(
      `select project_id, status, assignee_id from ${TASKS_TABLE} where id = $1 for update`,
      [id],
      client,
    );
    if (!before) throw new NotFoundError();
    const projectName = await projectFor(client, before.project_id, input.milestoneId);
    const moved = before.status !== input.status;
    await query(
      `update ${TASKS_TABLE} set milestone_id = $2, title = $3, description = $4, status = $5, priority = $6, assignee_id = $7, due_date = $8,
         labels = $9, checklist = $10,
         position = case when $11::double precision is null then position else $11 end,
         completed_at = case when $5 = 'done' then coalesce(completed_at, now()) else null end
       where id = $1`,
      [
        id,
        input.milestoneId,
        input.title,
        input.description,
        input.status,
        input.priority,
        input.assigneeId,
        input.dueDate,
        input.labels,
        JSON.stringify(input.checklist),
        moved ? await endOf(client, before.project_id, input.status) : null,
      ],
      client,
    );
    await logActivity(client, actor, {
      action: moved ? "status" : "update",
      entityType: ENTITY,
      entityId: id,
      projectId: before.project_id,
      summary: moved ? `Moved “${input.title}” to ${taskStatusLabels[input.status]}` : `Edited task “${input.title}”`,
    });
    if (input.assigneeId !== before.assignee_id) {
      await tellAssignee(client, actor, input.assigneeId, { id, title: input.title, projectId: before.project_id, projectName });
    }
  });
}

/** A drag on the board: the card goes to the bottom of another column. */
export async function moveTask(actor: AdminActor, id: string, status: TaskStatus): Promise<void> {
  assertCan(actor, "tasks:edit");
  await transaction(async (client) => {
    const before = await queryOne<{ project_id: string; status: TaskStatus; title: string }>(
      `select project_id, status, title from ${TASKS_TABLE} where id = $1 for update`,
      [id],
      client,
    );
    if (!before) throw new NotFoundError();
    if (before.status === status) return;
    await query(
      `update ${TASKS_TABLE} set status = $2, position = $3, completed_at = case when $2 = 'done' then now() else null end where id = $1`,
      [id, status, await endOf(client, before.project_id, status)],
      client,
    );
    await logActivity(client, actor, {
      action: "status",
      entityType: ENTITY,
      entityId: id,
      projectId: before.project_id,
      summary: `Moved “${before.title}” to ${taskStatusLabels[status]}`,
    });
    if (status !== "backlog" && status !== "todo") await startIfPlanned(client, actor, before.project_id, `work started on “${before.title}”`);
  });
}

export async function deleteTask(actor: AdminActor, id: string): Promise<void> {
  assertCan(actor, "tasks:delete");
  await transaction(async (client) => {
    const row = await queryOne<{ title: string; project_id: string }>(`delete from ${TASKS_TABLE} where id = $1 returning title, project_id`, [id], client);
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, { action: "delete", entityType: ENTITY, entityId: id, projectId: row.project_id, summary: `Deleted task “${row.title}”` });
  });
}
