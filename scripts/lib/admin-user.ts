import { hashPassword } from "better-auth/crypto";
import type { Client } from "pg";

export interface AdminUserInput {
  email: string;
  name: string;
  password: string;
  /** Omit to keep an existing admin's role (new admins default to editor). */
  role?: "admin" | "manager" | "hr" | "editor" | "seo";
  /** Overwrite the password if the account already exists. */
  resetPassword: boolean;
}

/** Creates or updates an admin account (user + credential account + admins row). */
export async function upsertAdminUser(client: Client, input: AdminUserInput): Promise<"created" | "updated"> {
  const email = input.email.trim().toLowerCase();
  if (input.password.length < 10) throw new Error("Password must be at least 10 characters.");
  const passwordHash = await hashPassword(input.password);

  await client.query("begin");
  try {
    const existing = await client.query<{ id: string }>("select id from users where email = $1", [email]);
    let userId = existing.rows[0]?.id;
    // A user is staff or a client, never both. (The portal table exists once its migration has run.)
    const portal = await client.query<{ ready: boolean }>("select to_regclass('portal_users') is not null as ready");
    if (userId && portal.rows[0].ready) {
      const isClient = await client.query("select 1 from portal_users where user_id = $1", [userId]);
      if (isClient.rowCount) throw new Error(`${email} is a client portal login. Use a different email for the staff account.`);
    }
    const status = userId ? "updated" : "created";

    if (!userId) {
      const inserted = await client.query<{ id: string }>(
        "insert into users (name, email, email_verified) values ($1, $2, true) returning id",
        [input.name, email],
      );
      userId = inserted.rows[0].id;
    }

    const account = await client.query("select id from accounts where user_id = $1 and provider_id = 'credential'", [userId]);
    if (account.rowCount === 0) {
      await client.query(
        "insert into accounts (user_id, account_id, provider_id, password) values ($1, $2, 'credential', $3)",
        [userId, userId, passwordHash],
      );
    } else if (input.resetPassword) {
      await client.query("update accounts set password = $2, updated_at = now() where user_id = $1 and provider_id = 'credential'", [
        userId,
        passwordHash,
      ]);
      await client.query("delete from sessions where user_id = $1", [userId]);
    }

    await client.query(
      `insert into admins (user_id, role, status) values ($1, coalesce($2, 'editor'), 'active')
       on conflict (user_id) do update set role = coalesce($2, admins.role), status = 'active'`,
      [userId, input.role ?? null],
    );
    await client.query(
      `insert into activity_log (actor_id, actor_email, action, entity_type, entity_id, summary)
       values (null, 'cli', $1, 'admin_user', $2, $3)`,
      [status === "created" ? "create" : "update", userId, `CLI ${status} admin ${email}`],
    );
    await client.query("commit");
    return status;
  } catch (error) {
    await client.query("rollback");
    throw error;
  }
}
