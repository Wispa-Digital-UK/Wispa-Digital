import "server-only";
import { hashPassword } from "better-auth/crypto";
import { activePortalPermissions, portalPermissionLabels } from "@/config/projects";
import { query, queryOne, transaction } from "@/lib/db";
import { canSendEmail, portalInviteEmail, sendEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { hashInviteToken, INVITE_DAYS, newInviteToken } from "@/lib/invite-tokens";
import { assertCan } from "@/lib/permissions";
import { isStoredPhoto } from "@/lib/profile-photo";
import { downloadObject, privateBucket, removeObjects } from "@/lib/storage";
import { CLIENTS_TABLE } from "@/models/crm";
import { PORTAL_INVITES_TABLE, PORTAL_USERS_TABLE, toPortalLogin } from "@/models/portal";
import { USERS_TABLE } from "@/models/system";
import { releaseOrphanAccount } from "@/services/accounts";
import { logActivity } from "@/services/activity-log";
import { setCredentialPassword } from "@/services/admin-users";
import { getBillingSender } from "@/services/site-settings";
import type { AdminActor } from "@/types/auth";
import type { Queryable } from "@/types/db";
import type { PortalLogin, PortalLoginRow, PortalUserStatus } from "@/types/models/portal";
import type { PortalPermission } from "@/types/models/projects";
import type { CreatedLogin, InviteDetails, InvitedPerson, InviteResult } from "@/types/services";
import type { PortalInviteInput } from "@/types/validations";

/*
 * Portal access from the admin: staff with clients:edit invite a client's people, resend links (or send a new
 * password link to someone who forgot theirs), suspend and remove logins. Each person sets their own password from a one-time link, like admin invites. The client
 * a login belongs to is fixed when it's created and never comes from the client side.
 */

const ENTITY = "client";

const inviteLink = (token: string) => new URL(`/portal/invite/${token}`, env().NEXT_PUBLIC_SITE_URL).toString();

/** A login of this client's, locked for the change; not found when it belongs to another client. */
async function lockLogin(client: Queryable, clientId: string, userId: string) {
  const row = await queryOne<{ name: string; email: string; status: PortalUserStatus; client_name: string }>(
    `select u.name, u.email, pu.status, coalesce(c.company, c.name) as client_name
     from ${PORTAL_USERS_TABLE} pu join ${USERS_TABLE} u on u.id = pu.user_id join ${CLIENTS_TABLE} c on c.id = pu.client_id
     where pu.user_id = $1 and pu.client_id = $2 for update of pu`,
    [userId, clientId],
    client,
  );
  if (!row) throw new NotFoundError();
  return row;
}

/** Replaces any open link for the login with a new one and returns its token. */
async function issueInvite(client: Queryable, userId: string, createdBy: string): Promise<string> {
  const token = newInviteToken();
  await query(
    `insert into ${PORTAL_INVITES_TABLE} (user_id, token_hash, expires_at, created_by)
     values ($1, $2, now() + make_interval(days => $3), $4)
     on conflict (user_id) do update set token_hash = excluded.token_hash, expires_at = excluded.expires_at,
       created_by = excluded.created_by, created_at = now()`,
    [userId, hashInviteToken(token), INVITE_DAYS, createdBy],
    client,
  );
  await query(`update ${PORTAL_USERS_TABLE} set invited_at = now() where user_id = $1`, [userId], client);
  return token;
}

/**
 * Emails the link when email is set up; either way the link comes back so staff can copy it. `reset` words it as
 * a new password for someone who already signs in.
 */
export async function deliverInvite(
  actor: AdminActor,
  login: { userId: string; name: string; email: string; clientName: string },
  token: string,
  reset = false,
): Promise<InviteResult> {
  const link = inviteLink(token);
  const message = portalInviteEmail(login.email, login.name, login.clientName, actor.name, link, await getBillingSender(), reset);
  const emailed = canSendEmail() && (await sendEmail(message)).ok;
  return { userId: login.userId, email: login.email, link, emailed };
}

/** The client's portal logins for its page in the admin: active first, then invited, then suspended. */
export async function listPortalLogins(actor: AdminActor, clientId: string): Promise<PortalLogin[]> {
  assertCan(actor, "clients:view");
  const rows = await query<PortalLoginRow>(
    `select pu.user_id, u.name, u.email, u.image, pu.status, pu.last_login_at, i.expires_at < now() as invite_expired
     from ${PORTAL_USERS_TABLE} pu
     join ${USERS_TABLE} u on u.id = pu.user_id
     left join ${PORTAL_INVITES_TABLE} i on i.user_id = pu.user_id
     where pu.client_id = $1
     order by case pu.status when 'active' then 0 when 'invited' then 1 else 2 end, u.name`,
    [clientId],
  );
  return rows.map(toPortalLogin);
}

/** A client login's profile photo, for the team. Null when they haven't added one. */
export async function getClientLoginPhoto(actor: AdminActor, userId: string): Promise<Buffer | null> {
  assertCan(actor, "clients:view");
  const row = await queryOne<{ image: string | null }>(
    `select u.image from ${USERS_TABLE} u join ${PORTAL_USERS_TABLE} pu on pu.user_id = u.id where u.id = $1`,
    [userId],
  );
  const image = row?.image ?? null;
  return isStoredPhoto(image) ? downloadObject(privateBucket(), image) : null;
}

/**
 * Inside a transaction: an invited login for one of the client's people, with its one-time link. Without
 * `permissions` the login gets the column's default. Hand the result to deliverInvite once the transaction commits.
 */
export async function createInvitedLogin(client: Queryable, actor: AdminActor, clientId: string, person: InvitedPerson): Promise<CreatedLogin> {
  const owner = await queryOne<{ client_name: string }>(`select coalesce(company, name) as client_name from ${CLIENTS_TABLE} where id = $1`, [clientId], client);
  if (!owner) throw new NotFoundError();
  await releaseOrphanAccount(client, person.email);
  const existing = await queryOne<{ id: string }>(`select id from ${USERS_TABLE} where lower(email) = lower($1)`, [person.email], client);
  if (existing) throw new ConflictError("This email already has an account (a client login or a team member). Use another address.", "email");

  const user = await queryOne<{ id: string }>(`insert into ${USERS_TABLE} (name, email, email_verified) values ($1, $2, false) returning id`, [person.name, person.email], client);
  if (!user) throw new Error("Insert returned no row");
  const values = [user.id, clientId, actor.userId, person.jobTitle ?? null];
  if (person.permissions) {
    await query(
      `insert into ${PORTAL_USERS_TABLE} (user_id, client_id, status, created_by, job_title, permissions) values ($1, $2, 'invited', $3, $4, $5)`,
      [...values, person.permissions],
      client,
    );
  } else {
    await query(`insert into ${PORTAL_USERS_TABLE} (user_id, client_id, status, created_by, job_title) values ($1, $2, 'invited', $3, $4)`, values, client);
  }
  const token = await issueInvite(client, user.id, actor.userId);
  await logActivity(client, actor, { action: "invite", entityType: ENTITY, entityId: clientId, summary: `Invited ${person.email} to the client portal` });
  return { login: { userId: user.id, name: person.name, email: person.email, clientName: owner.client_name }, token };
}

/** Creates an invited login for one of the client's people and sends them the link to set a password. */
export async function invitePortalUser(actor: AdminActor, clientId: string, input: PortalInviteInput): Promise<InviteResult> {
  assertCan(actor, "clients:edit");
  const { login, token } = await transaction((client) => createInvitedLogin(client, actor, clientId, input));
  return deliverInvite(actor, login, token);
}

/**
 * A fresh one-time link: for someone invited, to set their password; for an active login (a forgotten password),
 * to choose a new one. Any older link stops working. Suspended logins are restored first.
 */
export async function resendPortalInvite(actor: AdminActor, clientId: string, userId: string): Promise<InviteResult> {
  assertCan(actor, "clients:edit");
  const { login, token, reset } = await transaction(async (client) => {
    const row = await lockLogin(client, clientId, userId);
    if (row.status === "suspended") throw new ConflictError("Their access is suspended. Restore it first.");
    const issued = await issueInvite(client, userId, actor.userId);
    const reset = row.status === "active";
    await logActivity(client, actor, {
      action: reset ? "password" : "invite",
      entityType: ENTITY,
      entityId: clientId,
      summary: reset ? `Sent ${row.email} a link to set a new portal password` : `Sent a new portal invite to ${row.email}`,
    });
    return { login: { userId, name: row.name, email: row.email, clientName: row.client_name }, token: issued, reset };
  });
  return deliverInvite(actor, login, token, reset);
}

/** Suspends a login (signed out everywhere, can't sign in) or lets it sign in again. */
export async function setPortalUserStatus(actor: AdminActor, clientId: string, userId: string, status: "active" | "suspended"): Promise<void> {
  assertCan(actor, "clients:edit");
  await transaction(async (client) => {
    const row = await lockLogin(client, clientId, userId);
    if (row.status === "invited") throw new ConflictError("They haven't set a password yet. Resend the invite or remove the login.");
    if (row.status === status) return;
    await query(`update ${PORTAL_USERS_TABLE} set status = $2 where user_id = $1`, [userId, status], client);
    if (status === "suspended") await query(`delete from sessions where user_id = $1`, [userId], client);
    await logActivity(client, actor, {
      action: status === "suspended" ? "suspend" : "activate",
      entityType: ENTITY,
      entityId: clientId,
      summary: `${status === "suspended" ? "Suspended" : "Restored"} portal access for ${row.email}`,
    });
  });
}

/** What a login may do in the portal: approvals, messages and milestones. Applies from their next page. */
export async function setPortalUserPermissions(actor: AdminActor, clientId: string, userId: string, permissions: PortalPermission[]): Promise<void> {
  assertCan(actor, "clients:edit");
  await transaction(async (client) => {
    const row = await lockLogin(client, clientId, userId);
    await query(`update ${PORTAL_USERS_TABLE} set permissions = $2 where user_id = $1`, [userId, permissions], client);
    const given = permissions.filter((permission) => activePortalPermissions.includes(permission));
    const list = given.length ? given.map((permission) => portalPermissionLabels[permission].label.toLowerCase()).join(", ") : "nothing but their projects";
    await logActivity(client, actor, { action: "permissions", entityType: ENTITY, entityId: clientId, summary: `Portal access for ${row.email}: ${list}` });
  });
}

/** Removes a login altogether: the account, its sessions and any open invite. */
export async function removePortalUser(actor: AdminActor, clientId: string, userId: string): Promise<void> {
  assertCan(actor, "clients:edit");
  const photo = await transaction(async (client) => {
    const row = await lockLogin(client, clientId, userId);
    const removed = await queryOne<{ image: string | null }>(`delete from ${USERS_TABLE} where id = $1 returning image`, [userId], client);
    await logActivity(client, actor, { action: "delete", entityType: ENTITY, entityId: clientId, summary: `Removed portal access for ${row.email}` });
    return removed?.image ?? null;
  });
  if (isStoredPhoto(photo)) await removeObjects(privateBucket(), [photo]).catch((error: unknown) => console.error("[portal] could not remove a photo", error));
}

/** Who a portal link is for (an invite or a new password), for the set-password page; null when unknown or used. */
export async function getPortalInvite(token: string): Promise<InviteDetails | null> {
  return queryOne<InviteDetails>(
    `select u.name, u.email, i.expires_at < now() as expired
     from ${PORTAL_INVITES_TABLE} i join ${USERS_TABLE} u on u.id = i.user_id
     join ${PORTAL_USERS_TABLE} pu on pu.user_id = i.user_id
     where i.token_hash = $1 and pu.status in ('invited', 'active')`,
    [hashInviteToken(token)],
  );
}

/** Sets the password from a portal link and turns the login on. Returns their email for the sign-in page. */
export async function acceptPortalInvite(token: string, password: string): Promise<string> {
  const passwordHash = await hashPassword(password);
  return transaction(async (client) => {
    const invite = await queryOne<{ user_id: string; email: string; client_id: string; expired: boolean }>(
      `select i.user_id, u.email, pu.client_id, i.expires_at < now() as expired
       from ${PORTAL_INVITES_TABLE} i
       join ${USERS_TABLE} u on u.id = i.user_id
       join ${PORTAL_USERS_TABLE} pu on pu.user_id = i.user_id
       where i.token_hash = $1 and pu.status in ('invited', 'active') for update of i`,
      [hashInviteToken(token)],
      client,
    );
    if (!invite) throw new ConflictError("This link is not valid. Ask your Wispa contact for a new one.");
    if (invite.expired) throw new ConflictError("This link has expired. Ask your Wispa contact to send a new one.");

    await setCredentialPassword(client, invite.user_id, passwordHash);
    await query(`update ${USERS_TABLE} set email_verified = true where id = $1`, [invite.user_id], client);
    await query(`update ${PORTAL_USERS_TABLE} set status = 'active' where user_id = $1`, [invite.user_id], client);
    await query(`delete from ${PORTAL_INVITES_TABLE} where user_id = $1`, [invite.user_id], client);
    // A new password signs out every other device.
    await query(`delete from sessions where user_id = $1`, [invite.user_id], client);
    await logActivity(
      client,
      { userId: invite.user_id, email: invite.email, type: "client" },
      { action: "activate", entityType: ENTITY, entityId: invite.client_id, summary: `${invite.email} set their portal password` },
    );
    return invite.email;
  });
}
