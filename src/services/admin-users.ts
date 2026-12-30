import "server-only";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { cacheLife, cacheTag } from "next/cache";
import { allPermissions, defaultGrants, roleLabels } from "@/config/permissions";
import { query, queryOne, transaction } from "@/lib/db";
import { canSendEmail, inviteEmail, sendEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { hashInviteToken as hashToken, INVITE_DAYS, newInviteToken } from "@/lib/invite-tokens";
import { ConflictError, isCheckViolation, NotFoundError } from "@/lib/errors";
import { assertCan, permissionsFor } from "@/lib/permissions";
import { cacheTags } from "@/lib/revalidate";
import { INTERVIEW_FEEDBACK_TABLE, INTERVIEW_PARTICIPANTS_TABLE } from "@/models/hiring";
import { ADMIN_INVITES_TABLE, ADMINS_TABLE, ROLE_PERMISSIONS_TABLE, USERS_TABLE, toAdminUser } from "@/models/system";
import { releaseOrphanAccount } from "@/services/accounts";
import { logActivity } from "@/services/activity-log";
import type { AdminAccess, AdminActor, AdminRole, AdminStatus, EditableRole, Permission } from "@/types/auth";
import type { CountRow, Queryable } from "@/types/db";
import type { AdminUser, AdminUserRow, TeamOption } from "@/types/models/system";
import type { InviteDetails, InviteResult } from "@/types/services";
import type { InviteAdminInput } from "@/types/validations";

/*
 * Admin accounts. Better Auth has sign-up disabled, so accounts are written here directly, using
 * Better Auth's own password hashing. New people are invited: they get a link to set a password.
 */

const ENTITY = "admin_user";
/** A role the database doesn't accept yet means its migration hasn't run. */
function rethrowRoleNotReady(error: unknown): never {
  if (isCheckViolation(error)) {
    throw new ConflictError("The database doesn't support this role yet. Run npm run db:migrate, then try again.", "role");
  }
  throw error;
}


const inviteLink = (token: string) => new URL(`/login/invite/${token}`, env().NEXT_PUBLIC_SITE_URL).toString();

/**
 * Read on every admin request, so cached per user: a page load doesn't wait on the database for it.
 * The Users page expires the entry whenever someone's role, status or their role's permissions change.
 */
export async function getAdminAccess(userId: string): Promise<AdminAccess | null> {
  "use cache";
  cacheTag(cacheTags.adminRole(userId), cacheTags.rolePermissions);
  cacheLife("hours");
  const row = await queryOne<{ role: AdminRole; status: AdminStatus; permissions: string[] | null }>(
    `select a.role, a.status, rp.permissions
     from ${ADMINS_TABLE} a left join ${ROLE_PERMISSIONS_TABLE} rp on rp.role = a.role
     where a.user_id = $1`,
    [userId],
  );
  return row ? { role: row.role, status: row.status, permissions: permissionsFor(row.role, row.permissions) } : null;
}

/** Used by login so only active admins can start a session. */
export async function isAdminEmail(email: string): Promise<boolean> {
  const row = await queryOne<{ ok: boolean }>(
    `select true as ok from ${USERS_TABLE} u join ${ADMINS_TABLE} a on a.user_id = u.id where u.email = $1 and a.status = 'active'`,
    [email.toLowerCase()],
  );
  return Boolean(row);
}

/** Notes when an admin signed in, for the Users page. */
export async function recordLogin(email: string): Promise<void> {
  await query(
    `update ${ADMINS_TABLE} set last_login_at = now() where user_id = (select id from ${USERS_TABLE} where email = $1)`,
    [email.toLowerCase()],
  );
}

export async function listAdmins(actor: AdminActor): Promise<AdminUser[]> {
  assertCan(actor, "users:view");
  const rows = await query<AdminUserRow>(
    `select u.id, u.name, u.email, a.role, a.status, a.created_at, a.invited_at, a.last_login_at, i.expires_at as invite_expires_at,
       coalesce(i.expires_at < now(), false) as invite_expired,
       (select max(s.updated_at) from sessions s where s.user_id = u.id) as last_seen_at
     from ${USERS_TABLE} u
     join ${ADMINS_TABLE} a on a.user_id = u.id
     left join ${ADMIN_INVITES_TABLE} i on i.user_id = u.id
     order by case a.status when 'active' then 0 when 'invited' then 1 else 2 end,
       case a.role when 'admin' then 0 when 'manager' then 1 when 'hr' then 2 when 'editor' then 3 else 4 end, u.name`,
  );
  return rows.map(toAdminUser);
}

/** Active admins for "assigned to" pickers; any signed-in admin may read them. Cached until someone joins, leaves or is suspended. */
export async function listTeamOptions(): Promise<TeamOption[]> {
  "use cache";
  cacheTag(cacheTags.teamOptions);
  cacheLife("hours");
  return query<TeamOption>(
    `select u.id as value, u.name as label from ${USERS_TABLE} u join ${ADMINS_TABLE} a on a.user_id = u.id
     where a.status = 'active' order by u.name`,
  );
}

async function activeAdminCount(client: Queryable): Promise<number> {
  const row = await queryOne<CountRow>(
    `select count(*)::int as total from ${ADMINS_TABLE} where role = 'admin' and status = 'active'`,
    [],
    client,
  );
  return row?.total ?? 0;
}

/** Replaces any open invite for the user with a new one and returns its token. */
async function issueInvite(client: Queryable, userId: string, createdBy: string): Promise<string> {
  const token = newInviteToken();
  await query(
    `insert into ${ADMIN_INVITES_TABLE} (user_id, token_hash, expires_at, created_by)
     values ($1, $2, now() + make_interval(days => $3), $4)
     on conflict (user_id) do update set token_hash = excluded.token_hash, expires_at = excluded.expires_at,
       created_by = excluded.created_by, created_at = now()`,
    [userId, hashToken(token), INVITE_DAYS, createdBy],
    client,
  );
  await query(`update ${ADMINS_TABLE} set invited_at = now() where user_id = $1`, [userId], client);
  return token;
}

async function deliverInvite(actor: AdminActor, user: { id: string; name: string; email: string; role: AdminRole }, token: string): Promise<InviteResult> {
  const link = inviteLink(token);
  const emailed = canSendEmail() && (await sendEmail(inviteEmail(user.email, user.name, actor.name, roleLabels[user.role], link))).ok;
  return { userId: user.id, email: user.email, link, emailed };
}

/** Adds a person as "invited" and returns the link that lets them set a password (emailed when email is set up). */
export async function inviteAdmin(actor: AdminActor, input: InviteAdminInput): Promise<InviteResult> {
  assertCan(actor, "users:create");
  const { id, token } = await transaction(async (client) => {
    await releaseOrphanAccount(client, input.email);
    const existing = await queryOne<{ id: string }>(`select id from ${USERS_TABLE} where lower(email) = lower($1)`, [input.email], client);
    if (existing) throw new ConflictError("Someone with this email already has an account.", "email");

    const user = await queryOne<{ id: string }>(
      `insert into ${USERS_TABLE} (name, email, email_verified) values ($1, $2, false) returning id`,
      [input.name, input.email],
      client,
    );
    if (!user) throw new Error("Insert returned no row");
    await client
      .query(`insert into ${ADMINS_TABLE} (user_id, role, status, created_by) values ($1, $2, 'invited', $3)`, [user.id, input.role, actor.userId])
      .catch(rethrowRoleNotReady);
    const issued = await issueInvite(client, user.id, actor.userId);
    await logActivity(client, actor, {
      action: "invite",
      entityType: ENTITY,
      entityId: user.id,
      summary: `Invited ${input.email} as ${roleLabels[input.role]}`,
    });
    return { id: user.id, token: issued };
  });
  return deliverInvite(actor, { id, name: input.name, email: input.email, role: input.role }, token);
}

/** A new invite link for someone who hasn't accepted yet; the old link stops working. */
export async function resendInvite(actor: AdminActor, userId: string): Promise<InviteResult> {
  assertCan(actor, "users:edit");
  const { user, token } = await transaction(async (client) => {
    const row = await queryOne<{ id: string; name: string; email: string; role: AdminRole; status: AdminStatus }>(
      `select u.id, u.name, u.email, a.role, a.status from ${USERS_TABLE} u join ${ADMINS_TABLE} a on a.user_id = u.id where u.id = $1`,
      [userId],
      client,
    );
    if (!row) throw new NotFoundError();
    if (row.status !== "invited") throw new ConflictError("This person has already set their password.");
    const issued = await issueInvite(client, row.id, actor.userId);
    await logActivity(client, actor, { action: "invite", entityType: ENTITY, entityId: row.id, summary: `Sent a new invite to ${row.email}` });
    return { user: row, token: issued };
  });
  return deliverInvite(actor, user, token);
}

/** Who an invite link is for, for the invite page; null when the link is unknown. */
export async function getInvite(token: string): Promise<InviteDetails | null> {
  const row = await queryOne<{ name: string; email: string; expired: boolean }>(
    `select u.name, u.email, i.expires_at < now() as expired
     from ${ADMIN_INVITES_TABLE} i join ${USERS_TABLE} u on u.id = i.user_id
     join ${ADMINS_TABLE} a on a.user_id = i.user_id
     where i.token_hash = $1 and a.status = 'invited'`,
    [hashToken(token)],
  );
  return row;
}

/** Sets the invited person's password and makes them active. Returns who they are, so their cached access can be refreshed. */
export async function acceptInvite(token: string, password: string): Promise<{ userId: string; email: string }> {
  const passwordHash = await hashPassword(password);
  return transaction(async (client) => {
    const invite = await queryOne<{ user_id: string; email: string; expired: boolean }>(
      `select i.user_id, u.email, i.expires_at < now() as expired
       from ${ADMIN_INVITES_TABLE} i join ${USERS_TABLE} u on u.id = i.user_id
       where i.token_hash = $1 for update of i`,
      [hashToken(token)],
      client,
    );
    if (!invite) throw new ConflictError("This invite link is not valid. Ask an admin for a new one.");
    if (invite.expired) throw new ConflictError("This invite has expired. Ask an admin to send a new one.");

    await setCredentialPassword(client, invite.user_id, passwordHash);
    await query(`update ${USERS_TABLE} set email_verified = true where id = $1`, [invite.user_id], client);
    await query(`update ${ADMINS_TABLE} set status = 'active' where user_id = $1`, [invite.user_id], client);
    await query(`delete from ${ADMIN_INVITES_TABLE} where user_id = $1`, [invite.user_id], client);
    await logActivity(
      client,
      { userId: invite.user_id, email: invite.email },
      { action: "activate", entityType: ENTITY, entityId: invite.user_id, summary: `${invite.email} accepted their invite` },
    );
    return { userId: invite.user_id, email: invite.email };
  });
}

export async function updateAdminRole(actor: AdminActor, userId: string, role: AdminRole): Promise<void> {
  assertCan(actor, "users:edit");
  await transaction(async (client) => {
    const current = await queryOne<{ role: AdminRole; email: string }>(
      `select a.role, u.email from ${ADMINS_TABLE} a join ${USERS_TABLE} u on u.id = a.user_id where a.user_id = $1 for update of a`,
      [userId],
      client,
    );
    if (!current) throw new NotFoundError();
    if (current.role === role) return;
    if (current.role === "admin" && (await activeAdminCount(client)) <= 1) {
      throw new ConflictError("There must always be at least one active admin.");
    }
    await client.query(`update ${ADMINS_TABLE} set role = $2 where user_id = $1`, [userId, role]).catch(rethrowRoleNotReady);
    await logActivity(client, actor, {
      action: "role",
      entityType: ENTITY,
      entityId: userId,
      summary: `Changed ${current.email} to ${roleLabels[role]}`,
    });
  });
}

/** Suspends someone (signing them out everywhere) or lets them back in. */
export async function setAdminStatus(actor: AdminActor, userId: string, status: "active" | "suspended"): Promise<void> {
  assertCan(actor, "users:edit");
  if (userId === actor.userId) throw new ConflictError("You can't suspend your own account.");
  await transaction(async (client) => {
    const current = await queryOne<{ role: AdminRole; status: AdminStatus; email: string }>(
      `select a.role, a.status, u.email from ${ADMINS_TABLE} a join ${USERS_TABLE} u on u.id = a.user_id where a.user_id = $1 for update of a`,
      [userId],
      client,
    );
    if (!current) throw new NotFoundError();
    if (current.status === "invited") throw new ConflictError("They haven't accepted their invite yet. Remove them instead.");
    if (current.status === status) return;
    if (status === "suspended" && current.role === "admin" && (await activeAdminCount(client)) <= 1) {
      throw new ConflictError("There must always be at least one active admin.");
    }
    await query(`update ${ADMINS_TABLE} set status = $2 where user_id = $1`, [userId, status], client);
    if (status === "suspended") await query(`delete from sessions where user_id = $1`, [userId], client);
    await logActivity(client, actor, {
      action: status === "suspended" ? "suspend" : "activate",
      entityType: ENTITY,
      entityId: userId,
      summary: `${status === "suspended" ? "Suspended" : "Reactivated"} ${current.email}`,
    });
  });
}

/** Sets a new password and signs the user out everywhere. */
export async function resetAdminPassword(actor: AdminActor, userId: string, password: string): Promise<void> {
  assertCan(actor, "users:edit");
  const passwordHash = await hashPassword(password);
  await transaction(async (client) => {
    const user = await queryOne<{ email: string }>(`select email from ${USERS_TABLE} where id = $1`, [userId], client);
    if (!user) throw new NotFoundError();
    await setCredentialPassword(client, userId, passwordHash);
    if (userId !== actor.userId) await client.query(`delete from sessions where user_id = $1`, [userId]);
    await logActivity(client, actor, {
      action: "password",
      entityType: ENTITY,
      entityId: userId,
      summary: `Reset password for ${user.email}`,
    });
  });
}

export async function removeAdmin(actor: AdminActor, userId: string): Promise<void> {
  assertCan(actor, "users:delete");
  if (userId === actor.userId) throw new ConflictError("You can't remove your own account.");
  await transaction(async (client) => {
    const current = await queryOne<{ role: AdminRole; status: AdminStatus; email: string }>(
      `select a.role, a.status, u.email from ${ADMINS_TABLE} a join ${USERS_TABLE} u on u.id = a.user_id where a.user_id = $1`,
      [userId],
      client,
    );
    if (!current) throw new NotFoundError();
    if (current.role === "admin" && current.status === "active" && (await activeAdminCount(client)) <= 1) {
      throw new ConflictError("There must always be at least one active admin.");
    }
    const interviewed = await queryOne(
      `select 1 from ${INTERVIEW_FEEDBACK_TABLE} where interviewer_id = $1 union all select 1 from ${INTERVIEW_PARTICIPANTS_TABLE} where user_id = $1 limit 1`,
      [userId],
      client,
    );
    if (interviewed) throw new ConflictError("They have interviewed candidates, and removing them would lose their feedback. Suspend the account instead: they can’t sign in, and everything stays.");
    // Cascades to sessions, accounts, the invite and the admins row.
    await client.query(`delete from ${USERS_TABLE} where id = $1`, [userId]);
    await logActivity(client, actor, {
      action: "delete",
      entityType: ENTITY,
      entityId: userId,
      summary: `Removed ${roleLabels[current.role]} ${current.email}`,
    });
  });
}

/** Every editable role's permissions: what has been saved, or the defaults. */
export async function getRolePermissionMatrix(actor: AdminActor): Promise<Record<EditableRole, Permission[]>> {
  assertCan(actor, "users:view");
  const rows = await query<{ role: EditableRole; permissions: string[] }>(`select role, permissions from ${ROLE_PERMISSIONS_TABLE}`);
  const saved = new Map(rows.map((row) => [row.role, row.permissions]));
  const roles = Object.keys(defaultGrants) as EditableRole[];
  return Object.fromEntries(roles.map((role) => [role, permissionsFor(role, saved.get(role) ?? null)])) as Record<EditableRole, Permission[]>;
}

/** Saves one role's row of the matrix. Admins always keep everything, so their row is never stored. */
export async function updateRolePermissions(actor: AdminActor, role: EditableRole, permissions: string[]): Promise<void> {
  assertCan(actor, "users:edit");
  const known = new Set<string>(allPermissions);
  const clean = [...new Set(permissions.filter((permission) => known.has(permission)))];
  await transaction(async (client) => {
    await query(
      `insert into ${ROLE_PERMISSIONS_TABLE} (role, permissions, updated_by) values ($1, $2, $3)
       on conflict (role) do update set permissions = excluded.permissions, updated_by = excluded.updated_by, updated_at = now()`,
      [role, clean, actor.userId],
      client,
    );
    await logActivity(client, actor, {
      action: "permissions",
      entityType: "role",
      entityId: role,
      summary: `Updated what ${roleLabels[role]} can do (${clean.length} permissions)`,
    });
  });
}

/** Puts a role back to its default permissions. */
export async function resetRolePermissions(actor: AdminActor, role: EditableRole): Promise<void> {
  assertCan(actor, "users:edit");
  await transaction(async (client) => {
    await query(`delete from ${ROLE_PERMISSIONS_TABLE} where role = $1`, [role], client);
    await logActivity(client, actor, {
      action: "permissions",
      entityType: "role",
      entityId: role,
      summary: `Reset ${roleLabels[role]} to its default permissions`,
    });
  });
}

/** Any admin can change their own password; other sessions are signed out. */
export async function changeOwnPassword(
  actor: AdminActor,
  currentPassword: string,
  newPassword: string,
  currentSessionToken: string | null,
): Promise<void> {
  await replaceOwnPassword(actor.userId, currentPassword, newPassword, currentSessionToken, (client) =>
    logActivity(client, actor, { action: "password", entityType: ENTITY, entityId: actor.userId, summary: "Changed own password" }),
  );
}

/**
 * Checks someone's current password, sets the new one and signs out their other sessions (keeping the one
 * they are using). `log` records it in the same transaction. Shared by the admin and the client portal.
 */
export async function replaceOwnPassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
  currentSessionToken: string | null,
  log: (client: Queryable) => Promise<void>,
): Promise<void> {
  const account = await queryOne<{ password: string | null }>(
    `select password from accounts where user_id = $1 and provider_id = 'credential'`,
    [userId],
  );
  if (!account?.password || !(await verifyPassword({ hash: account.password, password: currentPassword }))) {
    throw new ConflictError("Your current password is incorrect.", "currentPassword");
  }
  const passwordHash = await hashPassword(newPassword);
  await transaction(async (client) => {
    await setCredentialPassword(client, userId, passwordHash);
    await client.query(`delete from sessions where user_id = $1 and token is distinct from $2`, [userId, currentSessionToken]);
    await log(client);
  });
}

/** Sets a user's sign-in password, adding the credential account if they have none yet. */
export async function setCredentialPassword(client: Queryable, userId: string, passwordHash: string): Promise<void> {
  const result = await client.query(
    `update accounts set password = $2, updated_at = now() where user_id = $1 and provider_id = 'credential'`,
    [userId, passwordHash],
  );
  if (result.rowCount === 0) {
    await client.query(
      `insert into accounts (user_id, account_id, provider_id, password) values ($1, $2, 'credential', $3)`,
      [userId, userId, passwordHash],
    );
  }
}
