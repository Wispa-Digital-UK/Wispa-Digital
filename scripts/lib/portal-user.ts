import { hashPassword } from "better-auth/crypto";
import type { Client } from "pg";

export interface PortalUserInput {
  email: string;
  name: string;
  password: string;
  clientId: string;
  /** Overwrite the password if the account already exists. */
  resetPassword: boolean;
}

/**
 * Creates or updates a client's portal login (user + credential account + portal_users row). Refuses a staff
 * account: a user is staff or a client, never both.
 */
export async function upsertPortalUser(client: Client, input: PortalUserInput): Promise<"created" | "updated"> {
  const email = input.email.trim().toLowerCase();
  if (input.password.length < 10) throw new Error("Password must be at least 10 characters.");
  const passwordHash = await hashPassword(input.password);

  await client.query("begin");
  try {
    const existing = await client.query<{ id: string; staff: boolean }>(
      "select u.id, exists (select 1 from admins a where a.user_id = u.id) as staff from users u where u.email = $1",
      [email],
    );
    if (existing.rows[0]?.staff) throw new Error(`${email} is a staff account. Use a different email for the portal login.`);
    let userId = existing.rows[0]?.id;
    const status = userId ? "updated" : "created";

    if (!userId) {
      const inserted = await client.query<{ id: string }>("insert into users (name, email, email_verified) values ($1, $2, true) returning id", [
        input.name,
        email,
      ]);
      userId = inserted.rows[0].id;
    }

    const account = await client.query("select id from accounts where user_id = $1 and provider_id = 'credential'", [userId]);
    if (account.rowCount === 0) {
      await client.query("insert into accounts (user_id, account_id, provider_id, password) values ($1, $2, 'credential', $3)", [
        userId,
        userId,
        passwordHash,
      ]);
    } else if (input.resetPassword) {
      await client.query("update accounts set password = $2, updated_at = now() where user_id = $1 and provider_id = 'credential'", [userId, passwordHash]);
      await client.query("delete from sessions where user_id = $1", [userId]);
    }

    await client.query(
      `insert into portal_users (user_id, client_id, status) values ($1, $2, 'active')
       on conflict (user_id) do update set client_id = excluded.client_id, status = 'active'`,
      [userId, input.clientId],
    );
    await client.query(
      `insert into activity_log (actor_id, actor_email, action, entity_type, entity_id, summary)
       values (null, 'cli', $1, 'client', $2, $3)`,
      [status === "created" ? "create" : "update", input.clientId, `CLI ${status} portal login ${email}`],
    );
    await client.query("commit");
    return status;
  } catch (error) {
    await client.query("rollback");
    throw error;
  }
}
