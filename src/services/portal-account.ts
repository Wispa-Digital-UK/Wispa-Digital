import "server-only";
import { queryOne, transaction } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import { CLIENTS_TABLE } from "@/models/crm";
import { PORTAL_USERS_TABLE, toClientActivityActor, toPortalProfile } from "@/models/portal";
import { USERS_TABLE } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import { replaceOwnPassword } from "@/services/admin-users";
import type { PortalActor } from "@/types/auth";
import type { PortalProfile, PortalProfileRow } from "@/types/models/portal";
import type { PortalProfileInput } from "@/types/validations";

/*
 * The signed-in client's own account. They can change their name, phone, job title and password; their
 * email, client, status and access stay with the team. Logged as the client against their client record.
 */

/** Their details and their company's, as the team keeps them. */
export async function getPortalProfile(actor: PortalActor): Promise<PortalProfile> {
  const row = await queryOne<PortalProfileRow>(
    `select u.name, u.email, pu.phone, pu.job_title, c.company, c.name as client_name, c.email as client_email, c.phone as client_phone,
       c.website as client_website
     from ${PORTAL_USERS_TABLE} pu join ${USERS_TABLE} u on u.id = pu.user_id join ${CLIENTS_TABLE} c on c.id = pu.client_id
     where pu.user_id = $1 and pu.client_id = $2`,
    [actor.userId, actor.clientId],
  );
  if (!row) throw new NotFoundError();
  return toPortalProfile(row);
}

export async function updatePortalProfile(actor: PortalActor, input: PortalProfileInput): Promise<void> {
  await transaction(async (client) => {
    const login = await queryOne<{ user_id: string }>(
      `update ${PORTAL_USERS_TABLE} set phone = $3, job_title = $4 where user_id = $1 and client_id = $2 returning user_id`,
      [actor.userId, actor.clientId, input.phone, input.jobTitle],
      client,
    );
    if (!login) throw new NotFoundError();
    await client.query(`update ${USERS_TABLE} set name = $2, updated_at = now() where id = $1`, [actor.userId, input.name]);
    await logActivity(client, toClientActivityActor(actor), {
      action: "update",
      entityType: "client",
      entityId: actor.clientId,
      summary: `${actor.email} updated their portal profile`,
    });
  });
}

/** Changes their password after checking the current one; their other devices are signed out. */
export async function changePortalPassword(actor: PortalActor, currentPassword: string, newPassword: string, sessionToken: string | null): Promise<void> {
  await replaceOwnPassword(actor.userId, currentPassword, newPassword, sessionToken, (client) =>
    logActivity(client, toClientActivityActor(actor), {
      action: "password",
      entityType: "client",
      entityId: actor.clientId,
      summary: `${actor.email} changed their portal password`,
    }),
  );
}
