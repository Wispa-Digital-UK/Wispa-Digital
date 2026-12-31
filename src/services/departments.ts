import "server-only";
import { query, queryOne, transaction } from "@/lib/db";
import { ConflictError, NotFoundError, rethrowUnique } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { slugify } from "@/lib/utils";
import { listedSql } from "@/models/archive";
import { JOB_OPENINGS_TABLE } from "@/models/content";
import { DEPARTMENTS_TABLE, toDepartment } from "@/models/hiring";
import { JOB_APPLICATIONS_TABLE } from "@/models/inbox";
import { logActivity } from "@/services/activity-log";
import type { AdminActor } from "@/types/auth";
import type { SelectOption } from "@/types/common";
import type { Department, DepartmentRow } from "@/types/models/hiring";
import type { DepartmentInput } from "@/types/validations";

const ENTITY = "department";
const NAME_TAKEN = "There is already a department with this name.";

/** Every department with how many jobs it has (and how many are open) and how many people applied to them. */
export async function listDepartments(actor: AdminActor): Promise<Department[]> {
  assertCan(actor, "jobs:view");
  const rows = await query<DepartmentRow>(
    `select d.id, d.name, d.slug, d.color, d.active, d.created_at,
       count(j.id)::int as job_count,
       count(j.id) filter (where j.status = 'open')::int as open_job_count,
       (select count(*)::int from ${JOB_APPLICATIONS_TABLE} a join ${JOB_OPENINGS_TABLE} aj on aj.id = a.job_id where aj.department_id = d.id and ${listedSql("a")})
         as applicant_count
     from ${DEPARTMENTS_TABLE} d left join ${JOB_OPENINGS_TABLE} j on j.department_id = d.id
     group by d.id order by lower(d.name)`,
  );
  return rows.map(toDepartment);
}

/**
 * The departments a job can be put in: the active ones, plus the job's own when it has been switched off since, so
 * editing the job doesn't move it.
 */
export async function listDepartmentOptions(actor: AdminActor, currentId?: string): Promise<SelectOption[]> {
  assertCan(actor, "jobs:view");
  const rows = await query<{ id: string; name: string; active: boolean }>(
    `select id, name, active from ${DEPARTMENTS_TABLE} where active or id = $1 order by lower(name)`,
    [currentId ?? null],
  );
  return rows.map((row) => ({ value: row.id, label: row.active ? row.name : `${row.name} (switched off)` }));
}

/** A slug for a department name, or a clear error for a name with no letters or numbers in it. */
function departmentSlug(name: string): string {
  const slug = slugify(name);
  if (!slug) throw new ConflictError("Use at least one letter or number in the name.", "name");
  return slug;
}

export async function createDepartment(actor: AdminActor, input: DepartmentInput): Promise<void> {
  assertCan(actor, "jobs:edit");
  try {
    await transaction(async (client) => {
      const row = await queryOne<{ id: string }>(
        `insert into ${DEPARTMENTS_TABLE} (name, slug, color, created_by) values ($1, $2, $3, $4) returning id`,
        [input.name, departmentSlug(input.name), input.color, actor.userId],
        client,
      );
      if (!row) throw new Error("Insert returned no row");
      await logActivity(client, actor, { action: "create", entityType: ENTITY, entityId: row.id, summary: `Added the department “${input.name}”` });
    });
  } catch (error) {
    rethrowUnique(error, "name", NAME_TAKEN);
  }
}

/** Renames or recolours a department. Its jobs follow, on the Careers page too. */
export async function updateDepartment(actor: AdminActor, id: string, input: DepartmentInput): Promise<void> {
  assertCan(actor, "jobs:edit");
  try {
    await transaction(async (client) => {
      const previous = await queryOne<{ name: string }>(`select name from ${DEPARTMENTS_TABLE} where id = $1 for update`, [id], client);
      if (!previous) throw new NotFoundError();
      await client.query(`update ${DEPARTMENTS_TABLE} set name = $2, slug = $3, color = $4 where id = $1`, [
        id,
        input.name,
        departmentSlug(input.name),
        input.color,
      ]);
      const renamed = previous.name !== input.name;
      await logActivity(client, actor, {
        action: "update",
        entityType: ENTITY,
        entityId: id,
        summary: renamed ? `Renamed the department “${previous.name}” to “${input.name}”` : `Updated the department “${input.name}”`,
      });
    });
  } catch (error) {
    rethrowUnique(error, "name", NAME_TAKEN);
  }
}

/** Switches a department on or off. Off: it stays on its jobs but can't be picked for one. */
export async function setDepartmentActive(actor: AdminActor, id: string, active: boolean): Promise<void> {
  assertCan(actor, "jobs:edit");
  await transaction(async (client) => {
    const row = await queryOne<{ name: string }>(`update ${DEPARTMENTS_TABLE} set active = $2 where id = $1 returning name`, [id, active], client);
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, {
      action: active ? "activate" : "deactivate",
      entityType: ENTITY,
      entityId: id,
      summary: `${active ? "Switched on" : "Switched off"} the department “${row.name}”`,
    });
  });
}

/** Deletes a department no job belongs to. One with jobs is switched off instead, so their history keeps its name. */
export async function deleteDepartment(actor: AdminActor, id: string): Promise<void> {
  assertCan(actor, "jobs:delete");
  await transaction(async (client) => {
    const current = await queryOne<{ name: string; jobs: number }>(
      `select d.name, (select count(*)::int from ${JOB_OPENINGS_TABLE} j where j.department_id = d.id) as jobs
       from ${DEPARTMENTS_TABLE} d where d.id = $1 for update`,
      [id],
      client,
    );
    if (!current) throw new NotFoundError();
    if (current.jobs > 0) {
      throw new ConflictError(
        `${current.jobs === 1 ? "A job belongs" : `${current.jobs} jobs belong`} to “${current.name}”. Switch it off instead, so it can’t be picked for new jobs.`,
      );
    }
    await client.query(`delete from ${DEPARTMENTS_TABLE} where id = $1`, [id]);
    await logActivity(client, actor, { action: "delete", entityType: ENTITY, entityId: id, summary: `Deleted the department “${current.name}”` });
  });
}

/** Every department, switched off or not, for filters across Hiring. Names aren't private: any signed-in admin may read them. */
export async function listDepartmentFilterOptions(): Promise<SelectOption[]> {
  const rows = await query<{ id: string; name: string }>(`select id, name from ${DEPARTMENTS_TABLE} order by lower(name)`);
  return rows.map((row) => ({ value: row.id, label: row.name }));
}
