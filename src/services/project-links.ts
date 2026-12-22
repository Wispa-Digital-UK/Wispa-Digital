import "server-only";
import { queryOne } from "@/lib/db";
import { ConflictError } from "@/lib/errors";
import { can } from "@/lib/permissions";
import { CLIENTS_TABLE } from "@/models/crm";
import { PROJECTS_TABLE } from "@/models/portal";
import type { AdminActor } from "@/types/auth";
import type { Queryable } from "@/types/db";
import type { ProjectLink } from "@/types/services";

/*
 * Linking proposals, invoices and the like to a project. Kept apart from the projects service so billing can
 * use it without the two importing each other.
 */

/** The project to store on a client's record: null for none, and refused when it belongs to another client. */
export async function projectOfClient(client: Queryable, projectId: string | null, clientId: string | null): Promise<string | null> {
  if (!projectId) return null;
  const row = clientId
    ? await queryOne<{ id: string }>(`select id from ${PROJECTS_TABLE} where id = $1 and client_id = $2`, [projectId, clientId], client)
    : null;
  if (!row) throw new ConflictError("That project belongs to another client. Choose its client, or start from the project.", "clientId");
  return row.id;
}

/** A project's name and client, for a "New invoice for <project>" page; null when it isn't there or can't be seen. */
export async function getProjectLink(actor: AdminActor, id: string): Promise<ProjectLink | null> {
  if (!can(actor, "projects:view")) return null;
  const row = await queryOne<{ id: string; name: string; client_id: string; client_name: string }>(
    `select p.id, p.name, p.client_id, c.name as client_name from ${PROJECTS_TABLE} p join ${CLIENTS_TABLE} c on c.id = p.client_id where p.id = $1`,
    [id],
  );
  return row ? { id: row.id, name: row.name, clientId: row.client_id, clientName: row.client_name } : null;
}
