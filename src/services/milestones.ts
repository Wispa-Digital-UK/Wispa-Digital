import "server-only";
import { projectStatusLabels } from "@/config/portal";
import { query, queryOne, transaction } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { MILESTONES_TABLE, PROJECTS_TABLE } from "@/models/portal";
import { TASKS_TABLE, toMilestone } from "@/models/projects";
import { truncate } from "@/lib/utils";
import { logActivity } from "@/services/activity-log";
import { notifyClient } from "@/services/notifications";
import type { AdminActor } from "@/types/auth";
import type { Queryable } from "@/types/db";
import type { ProjectStatus } from "@/types/models/portal";
import type { Milestone, MilestoneRow } from "@/types/models/projects";
import type { MilestoneInput } from "@/types/validations";

/**
 * A project's milestones: the steps the client can follow (unless hidden), with the tasks linked to each. They
 * drive the project: every change sets its progress and moves its status (see syncProject).
 */

const ENTITY = "milestone";

/**
 * Keeps a project in step with its milestones. Progress is the share that are done. A planned project goes in
 * progress once one is done, a running one is completed when the last one is, and a completed one opens again
 * when a milestone reopens or a new one is added. Projects on hold or cancelled keep their status.
 */
async function syncProject(client: Queryable, actor: AdminActor, projectId: string): Promise<void> {
  const project = await queryOne<{ name: string; status: ProjectStatus }>(`select name, status from ${PROJECTS_TABLE} where id = $1 for update`, [projectId], client);
  const counts = await queryOne<{ total: number; done: number }>(
    `select count(*)::int as total, count(completed_at)::int as done from ${MILESTONES_TABLE} where project_id = $1`,
    [projectId],
    client,
  );
  if (!project || !counts?.total) return;
  const allDone = counts.done === counts.total;
  const status: ProjectStatus =
    allDone && (project.status === "planning" || project.status === "active")
      ? "completed"
      : project.status === "planning" && counts.done > 0
        ? "active"
        : project.status === "completed" && !allDone
          ? "active"
          : project.status;
  await query(`update ${PROJECTS_TABLE} set progress = $2, status = $3 where id = $1`, [projectId, Math.round((counts.done / counts.total) * 100), status], client);
  if (status !== project.status) {
    await logActivity(client, actor, {
      action: "status",
      entityType: "project",
      entityId: projectId,
      projectId,
      summary: `Moved ${project.name} to ${projectStatusLabels[status]} (${counts.done} of ${counts.total} milestones done)`,
    });
  }
}

export async function listMilestones(actor: AdminActor, projectId: string): Promise<Milestone[]> {
  assertCan(actor, "projects:view");
  const rows = await query<MilestoneRow>(
    `select m.id, m.title, m.description, m.due_date::text as due_date, m.completed_at, m.position, m.client_visible,
       (select count(*)::int from ${TASKS_TABLE} t where t.milestone_id = m.id) as tasks,
       (select count(*)::int from ${TASKS_TABLE} t where t.milestone_id = m.id and t.status = 'done') as tasks_done,
       (m.completed_at is null and m.due_date < current_date) as overdue
     from ${MILESTONES_TABLE} m where m.project_id = $1 order by m.position, m.due_date nulls last, m.created_at`,
    [projectId],
  );
  return rows.map(toMilestone);
}

/** Locks a milestone and reads its project, so the log can file the change under it. */
async function lockMilestone(client: Queryable, id: string) {
  const row = await queryOne<{ project_id: string; title: string; description: string | null; completed: boolean; client_visible: boolean; client_id: string }>(
    `select m.project_id, m.title, m.description, m.completed_at is not null as completed, m.client_visible, p.client_id
     from ${MILESTONES_TABLE} m join ${PROJECTS_TABLE} p on p.id = m.project_id where m.id = $1 for update of m`,
    [id],
    client,
  );
  if (!row) throw new NotFoundError();
  return row;
}

export async function createMilestone(actor: AdminActor, projectId: string, input: MilestoneInput): Promise<void> {
  assertCan(actor, "projects:edit");
  await transaction(async (client) => {
    const row = await queryOne<{ id: string }>(
      `insert into ${MILESTONES_TABLE} (project_id, title, description, due_date, client_visible, position)
       select p.id, $2, $5, $3, $4, coalesce((select max(position) + 1 from ${MILESTONES_TABLE} where project_id = p.id), 0)
       from ${PROJECTS_TABLE} p where p.id = $1 returning id`,
      [projectId, input.title, input.dueDate, input.clientVisible, input.description],
      client,
    );
    if (!row) throw new NotFoundError("That project no longer exists.");
    await logActivity(client, actor, { action: "create", entityType: ENTITY, entityId: row.id, projectId, summary: `Added milestone “${input.title}”` });
    await syncProject(client, actor, projectId);
  });
}

export async function updateMilestone(actor: AdminActor, id: string, input: MilestoneInput): Promise<void> {
  assertCan(actor, "projects:edit");
  await transaction(async (client) => {
    const before = await lockMilestone(client, id);
    await query(`update ${MILESTONES_TABLE} set title = $2, due_date = $3, client_visible = $4, description = $5 where id = $1`, [id, input.title, input.dueDate, input.clientVisible, input.description], client);
    await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: id, projectId: before.project_id, summary: `Edited milestone “${input.title}”` });
  });
}

/** Marks a milestone done (the client is told what was finished, when they can see it) or open again, and moves the project with it. */
export async function setMilestoneDone(actor: AdminActor, id: string, done: boolean): Promise<void> {
  assertCan(actor, "projects:edit");
  await transaction(async (client) => {
    const before = await lockMilestone(client, id);
    if (before.completed === done) return;
    await query(`update ${MILESTONES_TABLE} set completed_at = case when $2 then now() else null end where id = $1`, [id, done], client);
    await logActivity(client, actor, {
      action: "status",
      entityType: ENTITY,
      entityId: id,
      projectId: before.project_id,
      summary: done ? `Completed milestone “${before.title}”` : `Reopened milestone “${before.title}”`,
    });
    await syncProject(client, actor, before.project_id);
    if (done && before.client_visible) {
      const notice = {
        type: "system" as const,
        title: `Milestone reached: ${before.title}`,
        message: before.description ? truncate(before.description, 240) : "See where your project is up to.",
        link: `/portal/projects/${before.project_id}`,
      };
      await notifyClient(client, before.client_id, notice, before.project_id);
    }
  });
}

/** Puts a milestone in the place of another of the same project, as a drag does. */
export async function moveMilestone(actor: AdminActor, id: string, over: string): Promise<void> {
  assertCan(actor, "projects:edit");
  await transaction(async (client) => {
    const before = await lockMilestone(client, id);
    const ids = (await query<{ id: string }>(`select id from ${MILESTONES_TABLE} where project_id = $1 order by position, due_date nulls last, created_at`, [before.project_id], client)).map(
      (row) => row.id,
    );
    const from = ids.indexOf(id);
    const to = ids.indexOf(over);
    if (to === -1) throw new NotFoundError();
    if (from === to) return;
    ids.splice(from, 1);
    ids.splice(to, 0, id);
    await query(`update ${MILESTONES_TABLE} m set position = o.n - 1 from unnest($1::uuid[]) with ordinality o(id, n) where m.id = o.id`, [ids], client);
    await logActivity(client, actor, { action: "reorder", entityType: ENTITY, entityId: id, projectId: before.project_id, summary: `Moved milestone “${before.title}” to place ${to + 1}` });
  });
}

/** Removes a milestone; its tasks stay, no longer linked to it. */
export async function deleteMilestone(actor: AdminActor, id: string): Promise<void> {
  assertCan(actor, "projects:edit");
  await transaction(async (client) => {
    const before = await lockMilestone(client, id);
    await query(`delete from ${MILESTONES_TABLE} where id = $1`, [id], client);
    await logActivity(client, actor, { action: "delete", entityType: ENTITY, entityId: id, projectId: before.project_id, summary: `Deleted milestone “${before.title}”` });
    await syncProject(client, actor, before.project_id);
  });
}
