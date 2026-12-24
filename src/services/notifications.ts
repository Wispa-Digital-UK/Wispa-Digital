import "server-only";
import { cache } from "react";
import { ADMIN_PAGE_SIZE } from "@/config/admin-nav";
import { query, queryOne } from "@/lib/db";
import { can, permissionsFor } from "@/lib/permissions";
import { MESSAGES_TABLE, PORTAL_USERS_TABLE, PROJECTS_TABLE } from "@/models/portal";
import { ADMINS_TABLE, NOTIFICATIONS_TABLE, ROLE_PERMISSIONS_TABLE, toNotification } from "@/models/system";
import type { AdminActor, AdminRole } from "@/types/auth";
import type { Paginated } from "@/types/content";
import type { CountRow, Queryable } from "@/types/db";
import type { AdminNotification, NotificationRow } from "@/types/models/system";
import type { LiveNotice, LivePulse, NotificationFeed, NotificationInput, NotificationOwner, NotificationQuery, NotificationRecipients } from "@/types/services";

/** Notifications older than this are cleared out whenever new ones are sent. */
const KEEP_DAYS = 90;

/** Active admins whose role has the permission (with the matrix as saved on the Users page). */
async function usersWith(client: Queryable, recipients: NotificationRecipients): Promise<string[]> {
  if ("userIds" in recipients) return recipients.userIds;
  const rows = await query<{ user_id: string; role: AdminRole; permissions: string[] | null }>(
    `select a.user_id, a.role, rp.permissions
     from ${ADMINS_TABLE} a left join ${ROLE_PERMISSIONS_TABLE} rp on rp.role = a.role
     where a.status = 'active'`,
    [],
    client,
  );
  const ids = rows.filter((row) => can({ permissions: permissionsFor(row.role, row.permissions) }, recipients.permission)).map((row) => row.user_id);
  return recipients.also?.length ? [...new Set([...ids, ...recipients.also])] : ids;
}

/**
 * Sends a notification to everyone who should see it. Pass the transaction client so it is sent
 * only if the change it is about commits. `except` leaves out the person who caused it.
 */
export async function notify(client: Queryable, recipients: NotificationRecipients, input: NotificationInput): Promise<void> {
  const userIds = (await usersWith(client, recipients)).filter((id) => id !== recipients.except);
  if (userIds.length === 0) return;
  await query(
    `insert into ${NOTIFICATIONS_TABLE} (user_id, type, title, message, link)
     select unnest($1::uuid[]), $2, $3, $4, $5`,
    [userIds, input.type, input.title, input.message ?? "", input.link ?? null],
    client,
  );
  await query(`delete from ${NOTIFICATIONS_TABLE} where created_at < now() - make_interval(days => $1)`, [KEEP_DAYS], client);
}

/**
 * Tells a client's active portal logins about something on their account. Links are portal paths. With a project,
 * nobody is told while that project is hidden from the client. Pass the transaction client, like `notify`.
 */
export async function notifyClient(client: Queryable, clientId: string, input: NotificationInput, projectId: string | null = null): Promise<void> {
  const rows = await query<{ user_id: string }>(
    `select pu.user_id from ${PORTAL_USERS_TABLE} pu where pu.client_id = $1 and pu.status = 'active'
       and ($2::uuid is null or exists (select 1 from ${PROJECTS_TABLE} p where p.id = $2 and p.client_id = $1 and p.client_visible))`,
    [clientId, projectId],
    client,
  );
  if (rows.length) await notify(client, { userIds: rows.map((row) => row.user_id) }, input);
}

/**
 * What's new for someone, in one small query so it can be asked often: a fingerprint (how many notifications are
 * unread, when the newest arrived and, for staff who read messages, when the newest message was written) that tells
 * an open page to refresh, and the newest few unread notifications, which the page announces as toasts.
 */
export async function getLivePulse(actor: NotificationOwner, withMessages: boolean): Promise<LivePulse> {
  const row = await queryOne<{ unread: number; latest: Date | null; message: Date | null; fresh: LiveNotice[] | null }>(
    `select count(*) filter (where read_at is null)::int as unread, max(created_at) as latest,
       ${withMessages ? `(select max(created_at) from ${MESSAGES_TABLE})` : "null::timestamptz"} as message,
       (select json_agg(json_build_object('id', n.id, 'type', n.type, 'title', n.title, 'message', n.message, 'link', n.link, 'createdAt', n.created_at) order by n.created_at desc)
        from (select * from ${NOTIFICATIONS_TABLE} where user_id = $1 and read_at is null order by created_at desc limit 3) n) as fresh
     from ${NOTIFICATIONS_TABLE} where user_id = $1`,
    [actor.userId],
  );
  return {
    version: [row?.unread ?? 0, row?.latest?.getTime() ?? 0, row?.message?.getTime() ?? 0].join("."),
    count: row?.unread ?? 0,
    unread: row?.fresh ?? [],
  };
}

/** The bell's dropdown: the newest few and how many are unread. */
export async function getNotificationFeed(actor: NotificationOwner, limit = 8): Promise<NotificationFeed> {
  const [rows, unread] = await Promise.all([
    query<NotificationRow>(`select * from ${NOTIFICATIONS_TABLE} where user_id = $1 order by created_at desc limit $2`, [actor.userId, limit]),
    countUnreadNotifications(actor),
  ]);
  return { items: rows.map(toNotification), unread };
}

/** The bell's badge. Shared per request by the desktop and mobile bells. */
export const countUnreadNotifications = cache(async (actor: NotificationOwner): Promise<number> => {
  const row = await queryOne<CountRow>(
    `select count(*)::int as total from ${NOTIFICATIONS_TABLE} where user_id = $1 and read_at is null`,
    [actor.userId],
  );
  return row?.total ?? 0;
});

export async function listNotifications(actor: NotificationOwner, options: NotificationQuery): Promise<Paginated<AdminNotification>> {
  const where = `where user_id = $1 ${options.unread ? "and read_at is null" : ""}`;
  const offset = (options.page - 1) * ADMIN_PAGE_SIZE;
  const [rows, count] = await Promise.all([
    query<NotificationRow>(
      `select * from ${NOTIFICATIONS_TABLE} ${where} order by created_at desc limit ${ADMIN_PAGE_SIZE} offset ${offset}`,
      [actor.userId],
    ),
    queryOne<CountRow>(`select count(*)::int as total from ${NOTIFICATIONS_TABLE} ${where}`, [actor.userId]),
  ]);
  return { items: rows.map(toNotification), total: count?.total ?? 0, page: options.page, pageSize: ADMIN_PAGE_SIZE };
}

/** Marks one notification (or, with no id, all of them) as read or unread. Only ever the actor's own. */
export async function setNotificationsRead(actor: NotificationOwner, id: string | null, read: boolean): Promise<void> {
  await query(
    `update ${NOTIFICATIONS_TABLE} set read_at = ${read ? "coalesce(read_at, now())" : "null"}
     where user_id = $1 and ($2::uuid is null or id = $2)`,
    [actor.userId, id],
  );
}

/** Marks one of the person's notifications read and returns where it points, or null when it isn't theirs. */
export async function openNotification(actor: NotificationOwner, id: string): Promise<string | null> {
  const row = await queryOne<{ link: string | null }>(
    `update ${NOTIFICATIONS_TABLE} set read_at = coalesce(read_at, now()) where user_id = $1 and id = $2 returning link`,
    [actor.userId, id],
  );
  return row ? (row.link ?? "") : null;
}

/** Deletes the actor's notifications that have been read. */
export async function clearReadNotifications(actor: AdminActor): Promise<number> {
  const rows = await query<{ id: string }>(
    `delete from ${NOTIFICATIONS_TABLE} where user_id = $1 and read_at is not null returning id`,
    [actor.userId],
  );
  return rows.length;
}
