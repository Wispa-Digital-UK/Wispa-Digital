import "server-only";
import { randomUUID } from "node:crypto";
import { ATTACHMENT_MAX_BYTES, ATTACHMENT_MIME_TYPES } from "@/config/options";
import { query, queryOne, transaction } from "@/lib/db";
import { ConflictError, NotFoundError, rethrowUnique } from "@/lib/errors";
import { assertPortalCan } from "@/lib/portal-permissions";
import { staffThreadHref } from "@/lib/projects";
import { createSignedUpload, objectInfo, privateBucket, removeObjects, signedDownloadUrl } from "@/lib/storage";
import { truncate } from "@/lib/utils";
import {
  MESSAGE_ATTACHMENTS_TABLE,
  MESSAGE_READS_TABLE,
  MESSAGE_THREADS_TABLE,
  MESSAGES_TABLE,
  PROJECTS_TABLE,
  shownToClient,
  toClientActivityActor,
  toClientMessage,
  toClientThread,
  UNREAD_MESSAGES_SQL,
} from "@/models/portal";
import { USERS_TABLE } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import { emailTeamAboutMessage } from "@/services/client-emails";
import { notify } from "@/services/notifications";
import type { PortalActor } from "@/types/auth";
import type { Queryable } from "@/types/db";
import type { ClientThread, ClientThreadDetail, PortalAttachmentRow, PortalMessageRow, PortalThreadRow } from "@/types/models/portal";
import type { SignedUpload, StoredObjectInfo } from "@/types/services";
import type { PortalMessageInput, PortalThreadInput } from "@/types/validations";

/*
 * Messages between a client and the team, from the client's side. Every query is scoped to `actor.clientId`;
 * a thread id from the URL is only ever used together with it, so another client's thread reads as not found.
 * A conversation on a project hidden from the client reads as not found too (`shownToClient`).
 * Internal notes (`messages.internal`) are staff-only: no portal query selects them.
 */

const ENTITY = "message_thread";

/** A visible message in thread `t`. */
const visibleIn = (alias: string) => `${alias}.thread_id = t.id and not ${alias}.internal`;

/** A one-time upload URL for a message attachment, in the client's own folder of the private bucket. */
export async function createPortalMessageUpload(actor: PortalActor, filename: string): Promise<SignedUpload> {
  assertPortalCan(actor, "messages");
  const safeName = filename.replace(/[^\w.-]+/g, "-").replace(/^-+|-+$/g, "").slice(-120) || "attachment";
  return createSignedUpload(privateBucket(), `portal/${actor.clientId}/messages/${randomUUID()}/${safeName}`);
}

/**
 * Checks each attachment finished uploading into this client's folder and is a type and size we accept.
 * The browser's word isn't taken for either: storage reports what actually arrived.
 */
async function checkAttachments(actor: PortalActor, files: PortalMessageInput["attachments"]): Promise<StoredObjectInfo[]> {
  const folder = `portal/${actor.clientId}/messages/`;
  if (files.some((file) => !file.path.startsWith(folder))) throw new ConflictError("Attach your files again.", "attachments");
  const stored = await Promise.all(files.map((file) => objectInfo(privateBucket(), file.path)));
  const found = stored.filter((info): info is StoredObjectInfo => info !== null);
  if (found.length !== files.length) throw new ConflictError("One of your files didn't finish uploading. Please attach it again.", "attachments");
  const allowed = ATTACHMENT_MIME_TYPES as readonly string[];
  if (found.some((info) => !allowed.includes(info.mimeType.split(";")[0]!.trim()) || info.size > ATTACHMENT_MAX_BYTES)) {
    // Refused files are deleted, so nothing the client couldn't send stays in their folder.
    await removeObjects(privateBucket(), files.map((file) => file.path)).catch((error: unknown) => console.error("[portal] could not delete refused attachments", error));
    throw new ConflictError("Attach PDFs, Office files, images, text or a zip, each 10 MB or smaller.", "attachments");
  }
  return found;
}

/** Adds a client's message with its files, marks the thread read for them and moves it to the top. */
async function insertMessage(
  client: Queryable,
  actor: PortalActor,
  threadId: string,
  input: PortalMessageInput,
  stored: StoredObjectInfo[],
): Promise<void> {
  const message = await queryOne<{ id: string }>(
    `insert into ${MESSAGES_TABLE} (thread_id, author_id, author_type, body) values ($1, $2, 'client', $3) returning id`,
    [threadId, actor.userId, input.body],
    client,
  );
  if (!message) throw new Error("Insert returned no row");
  for (const [i, file] of input.attachments.entries()) {
    await query(
      `insert into ${MESSAGE_ATTACHMENTS_TABLE} (message_id, path, filename, mime_type, size_bytes) values ($1, $2, $3, $4, $5)`,
      [message.id, file.path, file.filename, stored[i]!.mimeType, Math.max(stored[i]!.size, 1)],
      client,
    ).catch((error: unknown) => rethrowUnique(error, "attachments", "Attach your files again."));
  }
  await query(`update ${MESSAGE_THREADS_TABLE} set last_message_at = now() where id = $1`, [threadId], client);
  await markRead(client, actor, threadId);
}

async function markRead(client: Queryable | undefined, actor: PortalActor, threadId: string): Promise<void> {
  await query(
    `insert into ${MESSAGE_READS_TABLE} (thread_id, user_id, read_at)
     select t.id, $2::uuid, now() from ${MESSAGE_THREADS_TABLE} t where t.id = $1 and t.client_id = $3 and ${shownToClient("t")}
     on conflict (thread_id, user_id) do update set read_at = excluded.read_at`,
    [threadId, actor.userId, actor.clientId],
    client,
  );
}

/** Tells the team a client wrote, with the start of the message. */
async function tellTeam(client: Queryable, actor: PortalActor, thread: { id: string; projectId: string | null }, subject: string, body: string): Promise<void> {
  await notify(
    client,
    { permission: "messages:view" },
    { type: "message", title: `${actor.name} (${actor.clientName}): ${subject}`, message: truncate(body, 140), link: staffThreadHref(thread.id, thread.projectId) },
  );
}

/** The client's conversations, latest first, with the newest visible message and how many they haven't read. */
export async function listPortalThreads(actor: PortalActor): Promise<ClientThread[]> {
  assertPortalCan(actor, "messages");
  const rows = await query<PortalThreadRow>(
    `select t.id, t.subject, pr.id as project_id, pr.name as project_name, last.created_at as last_message_at, left(last.body, 160) as preview,
       last.author_id as last_author_id, last.author_name as last_author_name, last.author_image as last_author_image, last.author_type as last_author_type,
       (select count(*)::int from ${MESSAGES_TABLE} m where ${visibleIn("m")}) as message_count,
       (${UNREAD_MESSAGES_SQL}) as unread
     from ${MESSAGE_THREADS_TABLE} t
     left join ${PROJECTS_TABLE} pr on pr.id = t.project_id and pr.client_visible
     join lateral (
       select m.body, m.created_at, m.author_id, m.author_type, u.name as author_name, u.image as author_image
       from ${MESSAGES_TABLE} m left join ${USERS_TABLE} u on u.id = m.author_id
       where ${visibleIn("m")} order by m.created_at desc limit 1
     ) last on true
     where t.client_id = $1 and ${shownToClient("t")}
     order by last_message_at desc`,
    [actor.clientId, actor.userId],
  );
  return rows.map((row) => toClientThread(row, actor.userId));
}

/** One conversation with its visible messages and their files, or null when it isn't the client's. */
export async function getPortalThread(actor: PortalActor, id: string): Promise<ClientThreadDetail | null> {
  assertPortalCan(actor, "messages");
  const params = [id, actor.clientId];
  const [thread, messages, attachments] = await Promise.all([
    queryOne<{ id: string; subject: string; project_name: string | null }>(
      `select t.id, t.subject, pr.name as project_name from ${MESSAGE_THREADS_TABLE} t
       left join ${PROJECTS_TABLE} pr on pr.id = t.project_id and pr.client_visible
       where t.id = $1 and t.client_id = $2 and ${shownToClient("t")}`,
      params,
    ),
    query<PortalMessageRow>(
      `select m.id, m.author_type, m.author_id, u.name as author_name, u.image as author_image, m.body, m.created_at
       from ${MESSAGES_TABLE} m join ${MESSAGE_THREADS_TABLE} t on t.id = m.thread_id left join ${USERS_TABLE} u on u.id = m.author_id
       where t.id = $1 and t.client_id = $2 and not m.internal order by m.created_at`,
      params,
    ),
    query<PortalAttachmentRow>(
      `select a.id, a.message_id, a.filename, a.size_bytes::text as size_bytes
       from ${MESSAGE_ATTACHMENTS_TABLE} a join ${MESSAGES_TABLE} m on m.id = a.message_id join ${MESSAGE_THREADS_TABLE} t on t.id = m.thread_id
       where t.id = $1 and t.client_id = $2 and not m.internal order by a.created_at, a.filename`,
      params,
    ),
  ]);
  if (!thread || messages.length === 0) return null;
  return {
    id: thread.id,
    subject: thread.subject,
    projectName: thread.project_name,
    messages: messages.map((row) => toClientMessage(row, attachments, actor.userId)),
  };
}

/** Marks a conversation read for the signed-in person (not for anyone else at the client). */
export async function markPortalThreadRead(actor: PortalActor, id: string): Promise<void> {
  assertPortalCan(actor, "messages");
  await markRead(undefined, actor, id);
}

/** Starts a conversation in one of the client's projects, which must be one they can see. Returns the new thread's id. */
export async function startPortalThread(actor: PortalActor, input: PortalThreadInput): Promise<string> {
  assertPortalCan(actor, "messages");
  const stored = await checkAttachments(actor, input.attachments);
  const id = await transaction(async (client) => {
    const project = await queryOne<{ id: string }>(
      `select id from ${PROJECTS_TABLE} where id = $1 and client_id = $2 and client_visible`,
      [input.projectId, actor.clientId],
      client,
    );
    if (!project) throw new ConflictError("Pick one of your projects.", "projectId");
    const thread = await queryOne<{ id: string }>(
      `insert into ${MESSAGE_THREADS_TABLE} (client_id, project_id, subject, created_by) values ($1, $2, $3, $4) returning id`,
      [actor.clientId, input.projectId, input.subject, actor.userId],
      client,
    );
    if (!thread) throw new Error("Insert returned no row");
    await insertMessage(client, actor, thread.id, input, stored);
    await logActivity(client, toClientActivityActor(actor), {
      action: "create",
      entityType: ENTITY,
      entityId: thread.id,
      summary: `${actor.name} (${actor.clientName}) started a conversation: ${input.subject}`,
    });
    await tellTeam(client, actor, { id: thread.id, projectId: input.projectId }, input.subject, input.body);
    return thread.id;
  });
  await emailTeamAboutMessage(actor, id, input.body);
  return id;
}

/** Adds the client's reply to one of their conversations. */
export async function sendPortalMessage(actor: PortalActor, threadId: string, input: PortalMessageInput): Promise<void> {
  assertPortalCan(actor, "messages");
  const stored = await checkAttachments(actor, input.attachments);
  await transaction(async (client) => {
    const thread = await queryOne<{ subject: string; project_id: string | null }>(
      `select t.subject, t.project_id from ${MESSAGE_THREADS_TABLE} t where t.id = $1 and t.client_id = $2 and ${shownToClient("t")} for update of t`,
      [threadId, actor.clientId],
      client,
    );
    if (!thread) throw new NotFoundError("That conversation no longer exists.");
    await insertMessage(client, actor, threadId, input, stored);
    await logActivity(client, toClientActivityActor(actor), {
      action: "send",
      entityType: ENTITY,
      entityId: threadId,
      summary: `${actor.name} (${actor.clientName}) replied in ${thread.subject}`,
    });
    await tellTeam(client, actor, { id: threadId, projectId: thread.project_id }, thread.subject, input.body);
  });
  await emailTeamAboutMessage(actor, threadId, input.body);
}

/** A short-lived download link for a file on a visible message in one of the client's conversations. */
export async function getPortalAttachmentUrl(actor: PortalActor, threadId: string, attachmentId: string): Promise<string | null> {
  assertPortalCan(actor, "messages");
  const row = await queryOne<{ path: string; filename: string }>(
    `select a.path, a.filename from ${MESSAGE_ATTACHMENTS_TABLE} a
     join ${MESSAGES_TABLE} m on m.id = a.message_id join ${MESSAGE_THREADS_TABLE} t on t.id = m.thread_id
     where a.id = $1 and t.id = $2 and t.client_id = $3 and ${shownToClient("t")} and not m.internal`,
    [attachmentId, threadId, actor.clientId],
  );
  return row ? signedDownloadUrl(privateBucket(), row.path, row.filename, 120) : null;
}
