import "server-only";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { cacheLife, cacheTag } from "next/cache";
import { query, queryOne, transaction } from "@/lib/db";
import { ConflictError, isCheckViolation, NotFoundError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { cacheTags } from "@/lib/revalidate";
import { ADMINS_TABLE, USERS_TABLE, toAdminUser } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import type { AdminActor, AdminRole } from "@/types/auth";
import type { CountRow, Queryable } from "@/types/db";
import type { AdminUser, AdminUserRow } from "@/types/models/system";
import type { CreateAdminInput } from "@/types/validations";

/*
 * Admin accounts. Better Auth has sign-up disabled, so accounts are written
 * here directly, using Better Auth's own password hashing.
 */

const ENTITY = "admin_user";

/** A role the database doesn't accept yet means its migration hasn't run. */
function rethrowRoleNotReady(error: unknown): never {
  if (isCheckViolation(error)) {
    throw new ConflictError("The database doesn't support this role yet. Run npm run db:migrate, then try again.", "role");
  }
  throw error;
}

/**
 * Read on every admin request, so cached per user: a page load doesn't wait on the database for it.
 * The users actions expire the entry whenever an admin is added, changed or removed.
 */
export async function getAdminRole(userId: string): Promise<AdminRole | null> {
  "use cache";
  cacheTag(cacheTags.adminRole(userId));
  cacheLife("hours");
  const row = await queryOne<{ role: AdminRole }>(`select role from ${ADMINS_TABLE} where user_id = $1`, [userId]);
  return row?.role ?? null;
}

/** Used by login so non-admin accounts can't start a session. */
export async function isAdminEmail(email: string): Promise<boolean> {
  const row = await queryOne<{ ok: boolean }>(
    `select true as ok from ${USERS_TABLE} u join ${ADMINS_TABLE} a on a.user_id = u.id where u.email = $1`,
    [email.toLowerCase()],
  );
  return Boolean(row);
}

export async function listAdmins(actor: AdminActor): Promise<AdminUser[]> {
  assertCan(actor, "users:manage");
  const rows = await query<AdminUserRow>(
    `select u.id, u.name, u.email, a.role, a.created_at,
       (select max(s.updated_at) from sessions s where s.user_id = u.id) as last_seen_at
     from ${USERS_TABLE} u join ${ADMINS_TABLE} a on a.user_id = u.id
     order by case a.role when 'owner' then 0 when 'admin' then 1 when 'hr' then 2 else 3 end, u.name`,
  );
  return rows.map(toAdminUser);
}

async function ownerCount(client: Queryable): Promise<number> {
  const row = await queryOne<CountRow>(`select count(*)::int as total from ${ADMINS_TABLE} where role = 'owner'`, [], client);
  return row?.total ?? 0;
}

export async function createAdmin(actor: AdminActor, input: CreateAdminInput): Promise<AdminUser> {
  assertCan(actor, "users:manage");
  const passwordHash = await hashPassword(input.password);

  return transaction(async (client) => {
    const existing = await queryOne<{ id: string }>(`select id from ${USERS_TABLE} where email = $1`, [input.email], client);
    if (existing) throw new ConflictError("An account with this email already exists.", "email");

    const user = await queryOne<{ id: string }>(
      `insert into ${USERS_TABLE} (name, email, email_verified) values ($1, $2, true) returning id`,
      [input.name, input.email],
      client,
    );
    if (!user) throw new Error("Insert returned no row");
    await client.query(
      `insert into accounts (user_id, account_id, provider_id, password) values ($1, $2, 'credential', $3)`,
      [user.id, user.id, passwordHash],
    );
    await client
      .query(`insert into ${ADMINS_TABLE} (user_id, role, created_by) values ($1, $2, $3)`, [user.id, input.role, actor.userId])
      .catch(rethrowRoleNotReady);
    await logActivity(client, actor, {
      action: "create",
      entityType: ENTITY,
      entityId: user.id,
      summary: `Added ${input.role} ${input.email}`,
    });
    return toAdminUser({
      id: user.id,
      name: input.name,
      email: input.email,
      role: input.role,
      created_at: new Date(),
      last_seen_at: null,
    });
  });
}

export async function updateAdminRole(actor: AdminActor, userId: string, role: AdminRole): Promise<void> {
  assertCan(actor, "users:manage");
  await transaction(async (client) => {
    const current = await queryOne<{ role: AdminRole; email: string }>(
      `select a.role, u.email from ${ADMINS_TABLE} a join ${USERS_TABLE} u on u.id = a.user_id where a.user_id = $1 for update of a`,
      [userId],
      client,
    );
    if (!current) throw new NotFoundError();
    if (current.role === role) return;
    if (current.role === "owner" && (await ownerCount(client)) <= 1) {
      throw new ConflictError("There must always be at least one owner.");
    }
    await client.query(`update ${ADMINS_TABLE} set role = $2 where user_id = $1`, [userId, role]).catch(rethrowRoleNotReady);
    await logActivity(client, actor, {
      action: "role",
      entityType: ENTITY,
      entityId: userId,
      summary: `Changed ${current.email} to ${role}`,
    });
  });
}

/** Sets a new password and signs the user out everywhere. */
export async function resetAdminPassword(actor: AdminActor, userId: string, password: string): Promise<void> {
  assertCan(actor, "users:manage");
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
  assertCan(actor, "users:manage");
  if (userId === actor.userId) throw new ConflictError("You can't remove your own account.");
  await transaction(async (client) => {
    const current = await queryOne<{ role: AdminRole; email: string }>(
      `select a.role, u.email from ${ADMINS_TABLE} a join ${USERS_TABLE} u on u.id = a.user_id where a.user_id = $1`,
      [userId],
      client,
    );
    if (!current) throw new NotFoundError();
    if (current.role === "owner" && (await ownerCount(client)) <= 1) {
      throw new ConflictError("There must always be at least one owner.");
    }
    // Cascades to sessions, accounts and the admins row.
    await client.query(`delete from ${USERS_TABLE} where id = $1`, [userId]);
    await logActivity(client, actor, {
      action: "delete",
      entityType: ENTITY,
      entityId: userId,
      summary: `Removed ${current.role} ${current.email}`,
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
  const account = await queryOne<{ password: string | null }>(
    `select password from accounts where user_id = $1 and provider_id = 'credential'`,
    [actor.userId],
  );
  if (!account?.password || !(await verifyPassword({ hash: account.password, password: currentPassword }))) {
    throw new ConflictError("Your current password is incorrect.", "currentPassword");
  }
  const passwordHash = await hashPassword(newPassword);
  await transaction(async (client) => {
    await setCredentialPassword(client, actor.userId, passwordHash);
    await client.query(`delete from sessions where user_id = $1 and token is distinct from $2`, [
      actor.userId,
      currentSessionToken,
    ]);
    await logActivity(client, actor, {
      action: "password",
      entityType: ENTITY,
      entityId: actor.userId,
      summary: "Changed own password",
    });
  });
}

async function setCredentialPassword(client: Queryable, userId: string, passwordHash: string): Promise<void> {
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
