import "server-only";
import { randomUUID } from "node:crypto";
import { PROFILE_PHOTO_MAX_BYTES, PROFILE_PHOTO_SIZE, PROFILE_PHOTO_TYPES } from "@/config/portal";
import { queryOne, transaction } from "@/lib/db";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { squarePhoto } from "@/lib/image-processing";
import { isStoredPhoto, photoPath } from "@/lib/profile-photo";
import { downloadObject, privateBucket, removeObjects, uploadObject } from "@/lib/storage";
import { CLIENTS_TABLE } from "@/models/crm";
import { PORTAL_USERS_TABLE, toClientActivityActor, toPortalProfile } from "@/models/portal";
import { USERS_TABLE } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import { replaceOwnPassword } from "@/services/admin-users";
import type { PortalActor } from "@/types/auth";
import type { EmailPreferences, PortalProfile, PortalProfileRow } from "@/types/models/portal";
import type { PortalProfileInput } from "@/types/validations";

/*
 * The signed-in client's own account. They can change their name, photo, phone, job title, emails and password; their
 * email, client, status and access stay with the team. Logged as the client against their client record.
 */

/** Their details and their company's, as the team keeps them. */
export async function getPortalProfile(actor: PortalActor): Promise<PortalProfile> {
  const row = await queryOne<PortalProfileRow>(
    `select u.id as user_id, u.name, u.email, u.image, pu.phone, pu.job_title, c.company, c.name as client_name, c.email as client_email, c.phone as client_phone,
       c.website as client_website, pu.email_on_messages, pu.email_on_progress, pu.email_on_meetings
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

/** Which emails this login wants. The portal's own notifications aren't affected. */
export async function updateEmailPreferences(actor: PortalActor, input: EmailPreferences): Promise<void> {
  await transaction(async (client) => {
    const login = await queryOne<{ user_id: string }>(
      `update ${PORTAL_USERS_TABLE} set email_on_messages = $3, email_on_progress = $4, email_on_meetings = $5 where user_id = $1 and client_id = $2 returning user_id`,
      [actor.userId, actor.clientId, input.messages, input.progress, input.meetings],
      client,
    );
    if (!login) throw new NotFoundError();
    await logActivity(client, toClientActivityActor(actor), {
      action: "update",
      entityType: "client",
      entityId: actor.clientId,
      summary: `${actor.email} changed their portal email settings`,
    });
  });
}

/**
 * Sets their profile photo. The picture is cropped to a square and re-encoded on the server, so whatever was picked,
 * what is stored is a small WebP with nothing from the camera in it. The old photo is removed once the new one is saved.
 */
export async function setPortalPhoto(actor: PortalActor, file: File): Promise<void> {
  if (!(PROFILE_PHOTO_TYPES as readonly string[]).includes(file.type)) throw new ConflictError("Use a JPG, PNG or WebP photo.", "photo");
  if (file.size === 0 || file.size > PROFILE_PHOTO_MAX_BYTES) throw new ConflictError("Use a photo of 5 MB or less.", "photo");
  const photo = await squarePhoto(Buffer.from(await file.arrayBuffer()), PROFILE_PHOTO_SIZE).catch(() => {
    throw new ConflictError("We couldn't read that picture. Try another photo.", "photo");
  });
  const path = photoPath(actor.clientId, actor.userId, randomUUID());
  await uploadObject(privateBucket(), path, photo, "image/webp");
  const old = await savePhoto(actor, path, "added a profile photo").catch(async (error: unknown) => {
    await removeObjects(privateBucket(), [path]).catch(() => undefined);
    throw error;
  });
  await removeOldPhoto(old);
}

export async function removePortalPhoto(actor: PortalActor): Promise<void> {
  await removeOldPhoto(await savePhoto(actor, null, "removed their profile photo"));
}

/** Points users.image at the new photo (or at nothing) and returns the one it replaced. */
async function savePhoto(actor: PortalActor, path: string | null, what: string): Promise<string | null> {
  return transaction(async (client) => {
    const row = await queryOne<{ image: string | null }>(`select image from ${USERS_TABLE} where id = $1 for update`, [actor.userId], client);
    if (!row) throw new NotFoundError();
    await client.query(`update ${USERS_TABLE} set image = $2, updated_at = now() where id = $1`, [actor.userId, path]);
    await logActivity(client, toClientActivityActor(actor), { action: "update", entityType: "client", entityId: actor.clientId, summary: `${actor.email} ${what}` });
    return row.image;
  });
}

async function removeOldPhoto(image: string | null): Promise<void> {
  if (isStoredPhoto(image)) await removeObjects(privateBucket(), [image]).catch((error: unknown) => console.error("[portal] could not remove an old photo", error));
}

/** Someone's photo for a client: their own, or a colleague's at the same client. Null when there is none to show. */
export async function getPortalPhoto(actor: PortalActor, userId: string): Promise<Buffer | null> {
  const row = await queryOne<{ image: string | null }>(
    `select u.image from ${USERS_TABLE} u join ${PORTAL_USERS_TABLE} pu on pu.user_id = u.id where u.id = $1 and pu.client_id = $2`,
    [userId, actor.clientId],
  );
  const image = row?.image ?? null;
  return isStoredPhoto(image) ? downloadObject(privateBucket(), image) : null;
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
