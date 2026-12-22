import "server-only";
import { ADMIN_PAGE_SIZE } from "@/config/admin-nav";
import { query, queryOne, transaction } from "@/lib/db";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { privateBucket, signedDownloadUrl } from "@/lib/storage";
import { truncate } from "@/lib/utils";
import { CLIENTS_TABLE } from "@/models/crm";
import {
  MESSAGE_ATTACHMENTS_TABLE,
  MESSAGE_READS_TABLE,
  MESSAGE_THREADS_TABLE,
  MESSAGES_TABLE,
  PROJECTS_TABLE,
  shownToClient,
  STAFF_UNREAD_SQL,
  toStaffMessage,
  toStaffThread,
} from "@/models/portal";
import { USERS_TABLE } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import { emailClientAboutMessage } from "@/services/client-emails";
import { notifyClient } from "@/services/notifications";
import type { AdminActor } from "@/types/auth";
import type { Paginated } from "@/types/content";
import type { CountRow } from "@/types/db";
import type { PortalAttachmentRow, StaffMessageRow, StaffThread, StaffThreadCounts, StaffThreadDetail, StaffThreadRow } from "@/types/models/portal";
import type { StaffMessageInput, StaffThreadFilters, StaffThreadInput } from "@/types/validations";

/*
 * Client conversations from the team's side: the admin's Messages inbox. Staff with `messages:view` read every
 * thread, internal notes included; `messages:create` lets them reply or add a note. Unread counts are per
 * staff member and count only what clients wrote. `$1` is always the staff member's user id.
 */

const ENTITY = "message_thread";

const selectThreads = `
  select t.id, t.subject, t.client_id, coalesce(c.company, c.name) as client_name, t.project_id, pr.name as project_name, t.last_message_at,
    last.body as preview, last.author_type as last_author_type, last.internal as last_internal,
    (select count(*)::int from ${MESSAGES_TABLE} m where m.thread_id = t.id) as message_count,
    (${STAFF_UNREAD_SQL}) as unread
  from ${MESSAGE_THREADS_TABLE} t
  join ${CLIENTS_TABLE} c on c.id = t.client_id
  left join ${PROJECTS_TABLE} pr on pr.id = t.project_id
  left join lateral (
    select left(m.body, 160) as body, m.author_type, m.internal from ${MESSAGES_TABLE} m where m.thread_id = t.id order by m.created_at desc limit 1
  ) last on true`;

function filterSql(filters: StaffThreadFilters, params: unknown[]): string {
  const where: string[] = [];
  if (filters.show === "unread") where.push(`(${STAFF_UNREAD_SQL}) > 0`);
  if (filters.show === "unassigned") where.push(`t.project_id is null`);
  if (filters.client) {
    params.push(filters.client);
    where.push(`t.client_id = $${params.length}`);
  }
  if (filters.project) {
    params.push(filters.project);
    where.push(`t.project_id = $${params.length}`);
  }
  return where.length ? `where ${where.join(" and ")}` : "";
}

/** Every client conversation, latest first, with who it's with, which project and how many are unread. */
export async function listStaffThreads(actor: AdminActor, filters: StaffThreadFilters, page = 1, pageSize = ADMIN_PAGE_SIZE): Promise<Paginated<StaffThread>> {
  assertCan(actor, "messages:view");
  const params: unknown[] = [actor.userId];
  const where = filterSql(filters, params);
  const offset = (page - 1) * pageSize;
  const [rows, count] = await Promise.all([
    query<StaffThreadRow>(`${selectThreads} ${where} order by t.last_message_at desc limit ${pageSize} offset ${offset}`, params),
    queryOne<CountRow>(`select count(*)::int as total from (${selectThreads} ${where}) matched`, params),
  ]);
  return { items: rows.map(toStaffThread), total: count?.total ?? 0, page, pageSize };
}

/** Conversations without a project (from before every one had to be about one), and how many have unread messages. */
export async function countUnassignedThreads(actor: AdminActor, clientId?: string): Promise<StaffThreadCounts> {
  assertCan(actor, "messages:view");
  const row = await queryOne<StaffThreadCounts>(
    `select count(*)::int as "all", (count(*) filter (where (${STAFF_UNREAD_SQL}) > 0))::int as unread
     from ${MESSAGE_THREADS_TABLE} t where t.project_id is null ${clientId ? "and t.client_id = $2" : ""}`,
    clientId ? [actor.userId, clientId] : [actor.userId],
  );
  return row ?? { all: 0, unread: 0 };
}

/**
 * Files an older conversation that has no project under one of its client's projects. From then on it lives in
 * that project's Inbox, for the team and in the client's portal.
 */
export async function assignThreadToProject(actor: AdminActor, id: string, projectId: string): Promise<void> {
  assertCan(actor, "messages:create");
  await transaction(async (client) => {
    const thread = await queryOne<{ subject: string; client_id: string; project_id: string | null }>(
      `select subject, client_id, project_id from ${MESSAGE_THREADS_TABLE} where id = $1 for update`,
      [id],
      client,
    );
    if (!thread) throw new NotFoundError("That conversation no longer exists.");
    if (thread.project_id) throw new ConflictError("This conversation is already in a project.");
    const project = await queryOne<{ name: string }>(`select name from ${PROJECTS_TABLE} where id = $1 and client_id = $2`, [projectId, thread.client_id], client);
    if (!project) throw new ConflictError("Choose one of this client’s projects.", "projectId");
    await query(`update ${MESSAGE_THREADS_TABLE} set project_id = $2 where id = $1`, [id, projectId], client);
    await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: id, projectId, summary: `Filed “${thread.subject}” under ${project.name}` });
  });
}

/** One conversation with every message (internal notes too) and its files, or null when there's no such thread. */
export async function getStaffThread(actor: AdminActor, id: string): Promise<StaffThreadDetail | null> {
  assertCan(actor, "messages:view");
  const [thread, messages, attachments] = await Promise.all([
    queryOne<{ id: string; subject: string; client_id: string; client_name: string; project_id: string | null; project_name: string | null }>(
      `select t.id, t.subject, t.client_id, coalesce(c.company, c.name) as client_name, t.project_id, pr.name as project_name
       from ${MESSAGE_THREADS_TABLE} t join ${CLIENTS_TABLE} c on c.id = t.client_id left join ${PROJECTS_TABLE} pr on pr.id = t.project_id
       where t.id = $1`,
      [id],
    ),
    query<StaffMessageRow>(
      `select m.id, m.author_type, m.author_id, u.name as author_name, m.body, m.internal, m.created_at
       from ${MESSAGES_TABLE} m left join ${USERS_TABLE} u on u.id = m.author_id
       where m.thread_id = $1 order by m.created_at`,
      [id],
    ),
    query<PortalAttachmentRow>(
      `select a.id, a.message_id, a.filename, a.size_bytes::text as size_bytes
       from ${MESSAGE_ATTACHMENTS_TABLE} a join ${MESSAGES_TABLE} m on m.id = a.message_id
       where m.thread_id = $1 order by a.created_at, a.filename`,
      [id],
    ),
  ]);
  if (!thread) return null;
  return {
    id: thread.id,
    subject: thread.subject,
    clientId: thread.client_id,
    clientName: thread.client_name,
    projectId: thread.project_id,
    projectName: thread.project_name,
    messages: messages.map((row) => toStaffMessage(row, attachments, actor.userId)),
  };
}

/** Marks a conversation read for this staff member only. */
export async function markStaffThreadRead(actor: AdminActor, id: string): Promise<void> {
  assertCan(actor, "messages:view");
  await query(
    `insert into ${MESSAGE_READS_TABLE} (thread_id, user_id, read_at) select t.id, $2::uuid, now() from ${MESSAGE_THREADS_TABLE} t where t.id = $1
     on conflict (thread_id, user_id) do update set read_at = excluded.read_at`,
    [id, actor.userId],
  );
}

/**
 * Staff reply to a client, or add a note for the team. A reply goes to the client's portal logins as a
 * notification; a note never reaches the portal.
 */
export async function replyToClientThread(actor: AdminActor, id: string, input: StaffMessageInput): Promise<void> {
  assertCan(actor, "messages:create");
  await transaction(async (client) => {
    const thread = await queryOne<{ subject: string; client_id: string; client_name: string; project_id: string | null; shown: boolean }>(
      `select t.subject, t.client_id, coalesce(c.company, c.name) as client_name, t.project_id, ${shownToClient("t")} as shown
       from ${MESSAGE_THREADS_TABLE} t join ${CLIENTS_TABLE} c on c.id = t.client_id where t.id = $1 for update of t`,
      [id],
      client,
    );
    if (!thread) throw new NotFoundError("That conversation no longer exists.");
    await query(`insert into ${MESSAGES_TABLE} (thread_id, author_id, author_type, body, internal) values ($1, $2, 'staff', $3, $4)`, [id, actor.userId, input.body, input.internal], client);
    if (!input.internal) await query(`update ${MESSAGE_THREADS_TABLE} set last_message_at = now() where id = $1`, [id], client);
    await query(
      `insert into ${MESSAGE_READS_TABLE} (thread_id, user_id, read_at) values ($1, $2, now())
       on conflict (thread_id, user_id) do update set read_at = excluded.read_at`,
      [id, actor.userId],
      client,
    );
    await logActivity(client, actor, {
      action: input.internal ? "note" : "send",
      entityType: ENTITY,
      entityId: id,
      projectId: thread.project_id,
      summary: input.internal ? `Added an internal note in ${thread.subject} (${thread.client_name})` : `Replied to ${thread.client_name} in ${thread.subject}`,
    });
    // On a project hidden from the client the reply waits there, unannounced, until the project is shown.
    if (!input.internal && thread.shown) {
      await notifyClient(client, thread.client_id, {
        type: "message",
        title: `${actor.name} replied: ${thread.subject}`,
        message: truncate(input.body, 140),
        link: `/portal/messages/${id}`,
      });
    }
  });
  if (!input.internal) await emailClientAboutMessage(actor, id, input.body);
}

/**
 * The team starts a conversation with the client about a project. The client's logins are told; the thread is
 * read for the person who started it. Returns the thread's id.
 */
export async function startStaffThread(actor: AdminActor, projectId: string, input: StaffThreadInput): Promise<string> {
  assertCan(actor, "messages:create");
  const threadId = await transaction(async (client) => {
    const project = await queryOne<{ client_id: string; name: string; client_visible: boolean }>(
      `select client_id, name, client_visible from ${PROJECTS_TABLE} where id = $1`,
      [projectId],
      client,
    );
    if (!project) throw new NotFoundError("That project no longer exists.");
    const thread = await queryOne<{ id: string }>(
      `insert into ${MESSAGE_THREADS_TABLE} (client_id, project_id, subject, created_by) values ($1, $2, $3, $4) returning id`,
      [project.client_id, projectId, input.subject, actor.userId],
      client,
    );
    if (!thread) throw new Error("Insert returned no row");
    await query(`insert into ${MESSAGES_TABLE} (thread_id, author_id, author_type, body) values ($1, $2, 'staff', $3)`, [thread.id, actor.userId, input.body], client);
    await query(`insert into ${MESSAGE_READS_TABLE} (thread_id, user_id, read_at) values ($1, $2, now())`, [thread.id, actor.userId], client);
    await logActivity(client, actor, { action: "send", entityType: ENTITY, entityId: thread.id, projectId, summary: `Started “${input.subject}” with the client` });
    if (project.client_visible) {
      await notifyClient(client, project.client_id, {
        type: "message",
        title: `${actor.name}: ${input.subject}`,
        message: truncate(input.body, 140),
        link: `/portal/messages/${thread.id}`,
      });
    }
    return thread.id;
  });
  await emailClientAboutMessage(actor, threadId, input.body);
  return threadId;
}

/** A short-lived download link for a file on any message in the thread. */
export async function getStaffAttachmentUrl(actor: AdminActor, threadId: string, attachmentId: string): Promise<string | null> {
  assertCan(actor, "messages:view");
  const row = await queryOne<{ path: string; filename: string }>(
    `select a.path, a.filename from ${MESSAGE_ATTACHMENTS_TABLE} a join ${MESSAGES_TABLE} m on m.id = a.message_id
     where a.id = $1 and m.thread_id = $2`,
    [attachmentId, threadId],
  );
  return row ? signedDownloadUrl(privateBucket(), row.path, row.filename, 120) : null;
}
