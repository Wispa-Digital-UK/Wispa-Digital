import "server-only";
import { query, queryOne, transaction } from "@/lib/db";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { CLIENT_CONTACTS_TABLE } from "@/models/crm";
import { PORTAL_INVITES_TABLE, PORTAL_USERS_TABLE, PROJECTS_TABLE } from "@/models/portal";
import { PROJECT_CONTACTS_TABLE, toProjectContact } from "@/models/projects";
import { USERS_TABLE } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import { invitePortalUser } from "@/services/portal-access";
import type { AdminActor } from "@/types/auth";
import type { Queryable } from "@/types/db";
import type { ProjectContact, ProjectContactRow } from "@/types/models/projects";
import type { EntityOption, InviteResult } from "@/types/services";
import type { ProjectContactInput } from "@/types/validations";

/**
 * The client's people on a project, picked from the client's contacts. A contact's portal login is found by email
 * among the client's own logins, so portal access and permissions are managed from here as well as the client page.
 */

const ENTITY = "project";

export async function listProjectContacts(actor: AdminActor, projectId: string): Promise<ProjectContact[]> {
  assertCan(actor, "projects:view");
  const rows = await query<ProjectContactRow>(
    `select cc.id as contact_id, cc.name, cc.role, cc.email, cc.phone, pc.is_main,
       login.user_id as login_user_id, login.status as login_status, login.permissions as login_permissions,
       i.expires_at < now() as invite_expired
     from ${PROJECT_CONTACTS_TABLE} pc
     join ${CLIENT_CONTACTS_TABLE} cc on cc.id = pc.contact_id
     left join lateral (
       select pu.user_id, pu.status, pu.permissions from ${PORTAL_USERS_TABLE} pu join ${USERS_TABLE} u on u.id = pu.user_id
       where pu.client_id = cc.client_id and cc.email is not null and lower(u.email) = lower(cc.email) limit 1
     ) login on true
     left join ${PORTAL_INVITES_TABLE} i on i.user_id = login.user_id
     where pc.project_id = $1
     order by pc.is_main desc, cc.name`,
    [projectId],
  );
  return rows.map(toProjectContact);
}

/** The client's contacts not on the project yet, for its "Add a person" picker. */
export async function listAddableContacts(actor: AdminActor, projectId: string): Promise<EntityOption[]> {
  assertCan(actor, "projects:view");
  const rows = await query<{ id: string; name: string; role: string | null }>(
    `select cc.id, cc.name, cc.role from ${CLIENT_CONTACTS_TABLE} cc join ${PROJECTS_TABLE} p on p.client_id = cc.client_id
     where p.id = $1 and not exists (select 1 from ${PROJECT_CONTACTS_TABLE} pc where pc.project_id = p.id and pc.contact_id = cc.id)
     order by cc.is_primary desc, cc.name`,
    [projectId],
  );
  return rows.map((row) => ({ id: row.id, label: row.role ? `${row.name} (${row.role})` : row.name }));
}

/** Reads a contact of the project's client, refusing anyone else's. */
async function contactOf(client: Queryable | undefined, projectId: string, contactId: string) {
  const row = await queryOne<{ name: string; email: string | null; client_id: string }>(
    `select cc.name, cc.email, cc.client_id from ${CLIENT_CONTACTS_TABLE} cc join ${PROJECTS_TABLE} p on p.client_id = cc.client_id
     where p.id = $1 and cc.id = $2`,
    [projectId, contactId],
    client,
  );
  if (!row) throw new NotFoundError("That person isn’t one of this client’s contacts.");
  return row;
}

async function setMain(client: Queryable, projectId: string, contactId: string): Promise<void> {
  await query(`update ${PROJECT_CONTACTS_TABLE} set is_main = false where project_id = $1 and is_main`, [projectId], client);
  await query(`update ${PROJECT_CONTACTS_TABLE} set is_main = true where project_id = $1 and contact_id = $2`, [projectId, contactId], client);
}

export async function addProjectContact(actor: AdminActor, projectId: string, input: ProjectContactInput): Promise<void> {
  assertCan(actor, "projects:edit");
  await transaction(async (client) => {
    const contact = await contactOf(client, projectId, input.contactId);
    const added = await queryOne<{ contact_id: string }>(
      `insert into ${PROJECT_CONTACTS_TABLE} (project_id, contact_id) values ($1, $2) on conflict do nothing returning contact_id`,
      [projectId, input.contactId],
      client,
    );
    if (!added) throw new ConflictError(`${contact.name} is already on this project.`, "contactId");
    const first = await queryOne<{ total: number }>(`select count(*)::int as total from ${PROJECT_CONTACTS_TABLE} where project_id = $1`, [projectId], client);
    // The first person added is the main contact until someone else is chosen.
    if (input.isMain || first?.total === 1) await setMain(client, projectId, input.contactId);
    await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: projectId, projectId, summary: `Added ${contact.name} to the project` });
  });
}

export async function setMainProjectContact(actor: AdminActor, projectId: string, contactId: string): Promise<void> {
  assertCan(actor, "projects:edit");
  await transaction(async (client) => {
    const contact = await contactOf(client, projectId, contactId);
    await setMain(client, projectId, contactId);
    await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: projectId, projectId, summary: `Made ${contact.name} the main contact` });
  });
}

/** Takes someone off the project. Their portal login, if any, is left alone. */
export async function removeProjectContact(actor: AdminActor, projectId: string, contactId: string): Promise<void> {
  assertCan(actor, "projects:edit");
  await transaction(async (client) => {
    const contact = await contactOf(client, projectId, contactId);
    await query(`delete from ${PROJECT_CONTACTS_TABLE} where project_id = $1 and contact_id = $2`, [projectId, contactId], client);
    await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: projectId, projectId, summary: `Took ${contact.name} off the project` });
  });
}

/** Invites a contact to the client portal by their email, as the client page's "Portal access" does. */
export async function giveContactPortalAccess(actor: AdminActor, projectId: string, contactId: string): Promise<InviteResult> {
  const contact = await contactOf(undefined, projectId, contactId);
  if (!contact.email) throw new ConflictError(`Add an email address for ${contact.name} on the client’s page first.`);
  return invitePortalUser(actor, contact.client_id, { name: contact.name.slice(0, 80), email: contact.email.toLowerCase() });
}
