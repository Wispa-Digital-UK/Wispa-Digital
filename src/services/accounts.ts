import "server-only";
import { query } from "@/lib/db";
import { PORTAL_USERS_TABLE } from "@/models/portal";
import { ADMINS_TABLE, USERS_TABLE } from "@/models/system";
import type { Queryable } from "@/types/db";

/*
 * A sign-in account (users) belongs either to the team (admins) or to one client's portal (portal_users). One with
 * neither belongs to nobody: deleting a client used to leave its portal logins' accounts behind like that, holding
 * their email so it could never be invited again.
 */

/** SQL: the account `alias` is the team's or a portal login, so its email is really taken. */
export const accountInUse = (alias: string) =>
  `(exists (select 1 from ${ADMINS_TABLE} a where a.user_id = ${alias}.id) or exists (select 1 from ${PORTAL_USERS_TABLE} p where p.user_id = ${alias}.id))`;

/** Frees an email held by an account that belongs to nobody, before inviting someone with it. Sessions and invites go with it. */
export async function releaseOrphanAccount(client: Queryable, email: string): Promise<void> {
  await query(`delete from ${USERS_TABLE} u where lower(u.email) = lower($1) and not ${accountInUse("u")}`, [email], client);
}

/** Deletes the accounts of a client's portal logins, with the client, so their emails are free again. Never a team account. */
export async function deleteClientAccounts(client: Queryable, clientId: string): Promise<void> {
  await query(
    `delete from ${USERS_TABLE} u using ${PORTAL_USERS_TABLE} p
     where p.user_id = u.id and p.client_id = $1 and not exists (select 1 from ${ADMINS_TABLE} a where a.user_id = u.id)`,
    [clientId],
    client,
  );
}
