import "server-only";
import { portalPermissionLabels } from "@/config/projects";
import { query, queryOne, transaction } from "@/lib/db";
import { env } from "@/lib/env";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { CLIENT_CONTACTS_TABLE, CLIENTS_TABLE } from "@/models/crm";
import { PORTAL_USERS_TABLE, toClientActivityActor } from "@/models/portal";
import { USERS_TABLE } from "@/models/system";
import { accountInUse } from "@/services/accounts";
import { TEAM_REQUESTS_TABLE, toClientTeamRequest, toPortalTeammate, toTeamRequest } from "@/models/team-requests";
import { logActivity } from "@/services/activity-log";
import { emailRequesterAboutDecision, emailTeamAboutRequest } from "@/services/client-emails";
import { notify, notifyClient } from "@/services/notifications";
import { createInvitedLogin, deliverInvite } from "@/services/portal-access";
import type { AdminActor, PortalActor } from "@/types/auth";
import type { Queryable } from "@/types/db";
import type { PortalPermission } from "@/types/models/projects";
import type { ClientTeam, PortalTeammateRow, TeamRequest, TeamRequestRow } from "@/types/models/team-requests";
import type { InviteResult } from "@/types/services";
import type { TeamRequestInput } from "@/types/validations";

/*
 * Team member requests: a client asks for someone to join their portal, the team approves or rejects. Approving
 * makes the login (same client, the permissions the team chose) and sends the set-password link, so a client can
 * never give anyone access, or more access, by themselves. Portal functions take the actor and never a client id.
 */

const ENTITY = "client";

const selectRequests = `
  select r.*, coalesce(c.company, c.name) as client_name, rb.name as requested_by_name, db.name as decided_by_name
  from ${TEAM_REQUESTS_TABLE} r
  join ${CLIENTS_TABLE} c on c.id = r.client_id
  left join ${USERS_TABLE} rb on rb.id = r.requested_by
  left join ${USERS_TABLE} db on db.id = r.decided_by`;

/** Waiting ones first, then the latest decisions. */
const ORDER = `order by (r.status = 'pending') desc, coalesce(r.decided_at, r.created_at) desc`;

/** Decided requests shown beside the waiting ones. */
const RECENT_DECIDED = 10;

/** The client's logins plus their open requests: what counts against the limit. */
async function seatsUsed(client: Queryable | undefined, clientId: string): Promise<number> {
  const row = await queryOne<{ used: number }>(
    `select (select count(*)::int from ${PORTAL_USERS_TABLE} where client_id = $1)
       + (select count(*)::int from ${TEAM_REQUESTS_TABLE} where client_id = $1 and status = 'pending') as used`,
    [clientId],
    client,
  );
  return row?.used ?? 0;
}

const permissionList = (permissions: PortalPermission[]) =>
  permissions.length ? permissions.map((permission) => portalPermissionLabels[permission].label.toLowerCase()).join(", ") : "projects only";

// --- The team's side ------------------------------------------------------------

/** A client's requests: every waiting one and the latest decided ones. */
export async function listTeamRequests(actor: AdminActor, clientId: string): Promise<TeamRequest[]> {
  assertCan(actor, "clients:view");
  const rows = await query<TeamRequestRow>(
    `${selectRequests} where r.client_id = $1 and (r.status = 'pending' or r.id in (
       select id from ${TEAM_REQUESTS_TABLE} where client_id = $1 and status <> 'pending' order by decided_at desc nulls last limit ${RECENT_DECIDED}))
     ${ORDER}`,
    [clientId],
  );
  return rows.map(toTeamRequest);
}

/** Locks a waiting request; a decided or missing one can't be decided again. */
async function lockPending(client: Queryable, id: string) {
  const row = await queryOne<TeamRequestRow>(`${selectRequests} where r.id = $1 for update of r`, [id], client);
  if (!row) throw new NotFoundError();
  if (row.status !== "pending") throw new ConflictError("Someone has already decided this request.");
  return toTeamRequest(row);
}

/**
 * Approves a request with the permissions the team chose: the person gets a login under the same client, is added
 * to the client's contacts (unless they are one already) and is sent a link to set their password.
 */
export async function approveTeamRequest(actor: AdminActor, id: string, permissions: PortalPermission[]): Promise<InviteResult> {
  assertCan(actor, "clients:edit");
  const created = await transaction(async (client) => {
    const request = await lockPending(client, id);
    // This request holds a seat already, so the others must leave room for it.
    if ((await seatsUsed(client, request.clientId)) > env().PORTAL_MEMBER_LIMIT) {
      throw new ConflictError(`${request.clientName} already has ${env().PORTAL_MEMBER_LIMIT} portal logins. Remove one first.`);
    }
    const created = await createInvitedLogin(client, actor, request.clientId, { name: request.name, email: request.email, jobTitle: request.jobTitle, permissions });
    await query(
      `insert into ${CLIENT_CONTACTS_TABLE} (client_id, name, role, email)
       select $1, $2, $3, $4 where not exists (select 1 from ${CLIENT_CONTACTS_TABLE} where client_id = $1 and lower(email) = lower($4))`,
      [request.clientId, request.name, request.jobTitle, request.email],
      client,
    );
    await query(
      `update ${TEAM_REQUESTS_TABLE} set status = 'approved', permissions = $2, decided_by = $3, decided_at = now(), user_id = $4 where id = $1`,
      [id, permissions, actor.userId, created.login.userId],
      client,
    );
    await logActivity(client, actor, {
      action: "approve",
      entityType: ENTITY,
      entityId: request.clientId,
      summary: `Approved adding ${request.name} (${request.email}) to the portal: ${permissionList(permissions)}`,
    });
    await notifyClient(client, request.clientId, {
      type: "team_request",
      title: `${request.name} was added to your portal`,
      message: "They’ll get an email with a link to set their password.",
      link: "/portal/team",
    });
    return created;
  });
  const invite = await deliverInvite(actor, created.login, created.token);
  await emailRequesterAboutDecision(actor, id);
  return invite;
}

/** Turns a request down; the client sees the reason. */
export async function rejectTeamRequest(actor: AdminActor, id: string, reason: string): Promise<void> {
  assertCan(actor, "clients:edit");
  await transaction(async (client) => {
    const request = await lockPending(client, id);
    await query(`update ${TEAM_REQUESTS_TABLE} set status = 'rejected', reason = $2, decided_by = $3, decided_at = now() where id = $1`, [id, reason, actor.userId], client);
    await logActivity(client, actor, { action: "reject", entityType: ENTITY, entityId: request.clientId, summary: `Turned down adding ${request.name} (${request.email}) to the portal` });
    await notifyClient(client, request.clientId, {
      type: "team_request",
      title: `Your request to add ${request.name} wasn’t approved`,
      message: reason,
      link: "/portal/team",
    });
  });
  await emailRequesterAboutDecision(actor, id);
}

// --- The portal's side -----------------------------------------------------------

/** The client's people with a login, their requests, and how many of their seats are taken. */
export async function getClientTeam(actor: PortalActor): Promise<ClientTeam> {
  const [members, requests, used] = await Promise.all([
    query<PortalTeammateRow>(
      `select pu.user_id, u.name, u.email, u.image, pu.job_title, pu.permissions, pu.status
       from ${PORTAL_USERS_TABLE} pu join ${USERS_TABLE} u on u.id = pu.user_id
       where pu.client_id = $1
       order by case pu.status when 'active' then 0 when 'invited' then 1 else 2 end, u.name`,
      [actor.clientId],
    ),
    query<TeamRequestRow>(`${selectRequests} where r.client_id = $1 and r.status <> 'approved' ${ORDER} limit 20`, [actor.clientId]),
    seatsUsed(undefined, actor.clientId),
  ]);
  return {
    members: members.map((row) => toPortalTeammate(row, actor.userId)),
    requests: requests.map((row) => toClientTeamRequest(toTeamRequest(row))),
    used,
    limit: env().PORTAL_MEMBER_LIMIT,
  };
}

/**
 * A client asks for someone to join their portal. The ticked permissions are only a suggestion. Refused when the
 * email already has an account or a waiting request, or when the client is at their limit.
 */
export async function requestTeamMember(actor: PortalActor, input: TeamRequestInput, permissions: PortalPermission[]): Promise<void> {
  const limit = env().PORTAL_MEMBER_LIMIT;
  await transaction(async (client) => {
    // One client's requests at a time, so two can't both take the last seat.
    await queryOne(`select id from ${CLIENTS_TABLE} where id = $1 for update`, [actor.clientId], client);
    if ((await seatsUsed(client, actor.clientId)) >= limit) {
      throw new ConflictError(`Your portal can have up to ${limit} people. Ask your Wispa contact if you need more.`);
    }
    const taken = await queryOne<{ taken: boolean }>(
      `select exists (select 1 from ${USERS_TABLE} u where lower(u.email) = $1 and ${accountInUse("u")})
          or exists (select 1 from ${TEAM_REQUESTS_TABLE} where lower(email) = $1 and status = 'pending') as taken`,
      [input.email],
      client,
    );
    // The same answer whether the address is taken here or elsewhere, so it can't be used to look people up.
    if (taken?.taken) throw new ConflictError("This email already has access or a request waiting. Ask your Wispa contact if that’s wrong.", "email");

    await query(
      `insert into ${TEAM_REQUESTS_TABLE} (client_id, requested_by, name, email, job_title, relationship, permissions) values ($1, $2, $3, $4, $5, $6, $7)`,
      [actor.clientId, actor.userId, input.name, input.email, input.jobTitle, input.relationship, permissions],
      client,
    );
    await logActivity(client, toClientActivityActor(actor), {
      action: "request",
      entityType: ENTITY,
      entityId: actor.clientId,
      summary: `${actor.name} asked to add ${input.name} (${input.email}) to the portal`,
    });
    await notify(
      client,
      { permission: "clients:edit" },
      {
        type: "team_request",
        title: `${actor.clientName} wants to add ${input.name} to their portal`,
        message: `Asked by ${actor.name}. Approve or reject it on the client’s page.`,
        link: `/admin/clients/${actor.clientId}#team-requests`,
      },
    );
  });
  await emailTeamAboutRequest(actor, { name: input.name, email: input.email, jobTitle: input.jobTitle });
}
