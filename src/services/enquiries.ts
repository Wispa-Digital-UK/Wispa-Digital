import "server-only";
import { randomUUID } from "node:crypto";
import { ADMIN_PAGE_SIZE } from "@/config/admin-nav";
import { enquiryStatusLabels } from "@/config/crm";
import { query, queryOne, transaction } from "@/lib/db";
import { screenEnquiry } from "@/lib/enquiry-screen";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { createSignedUpload, objectInfo, privateBucket, removeObjects, signedDownloadUrl } from "@/lib/storage";
import { CONTACT_ENQUIRIES_TABLE, ENQUIRY_ATTACHMENTS_TABLE, ENQUIRY_NOTES_TABLE, toEnquiry, toEnquiryAttachment, toRecordNote } from "@/models/inbox";
import { USERS_TABLE } from "@/models/system";
import { listRecordActivity, logActivity } from "@/services/activity-log";
import { notify } from "@/services/notifications";
import type { AdminActor } from "@/types/auth";
import type { Paginated } from "@/types/content";
import type { CountRow } from "@/types/db";
import type { Enquiry, EnquiryAttachment, EnquiryAttachmentRow, EnquiryRow, EnquiryStatus, RecordNoteRow } from "@/types/models/inbox";
import type { EnquiryCounts, EnquiryDetail, EnquiryFilters, EnquiryQuery, EnquirySender, NewEnquiry, ReceivedEnquiry, SignedUpload } from "@/types/services";
import { ENQUIRY_STATUSES } from "@/types/models/inbox";

const ENTITY = "contact_enquiry";

/** Enquiries one visitor can send in an hour before the form asks them to email instead. */
const HOURLY_LIMIT = 5;

/** Most rows a CSV export returns. */
const EXPORT_LIMIT = 5000;

const selectEnquiry = `
  select e.*, changed.name as status_changed_by_name, assignee.name as assigned_to_name
  from ${CONTACT_ENQUIRIES_TABLE} e
  left join ${USERS_TABLE} changed on changed.id = e.status_changed_by
  left join ${USERS_TABLE} assignee on assignee.id = e.assigned_to`;

function filterSql(actor: AdminActor, filters: EnquiryFilters, params: unknown[]): string {
  const where: string[] = [];
  const add = (value: unknown) => {
    params.push(value);
    return `$${params.length}`;
  };
  // Spam stays out of "All": it only shows under its own tab.
  if (filters.status) where.push(`e.status = ${add(filters.status)}`);
  else where.push("e.status <> 'spam'");
  if (filters.assignee === "me") where.push(`e.assigned_to = ${add(actor.userId)}`);
  else if (filters.assignee === "none") where.push("e.assigned_to is null");
  if (filters.search) {
    const term = add(`%${filters.search}%`);
    where.push(`(e.reference ilike ${term} or e.name ilike ${term} or e.email ilike ${term} or e.company ilike ${term} or e.message ilike ${term})`);
  }
  return `where ${where.join(" and ")}`;
}

export async function listEnquiries(actor: AdminActor, options: EnquiryQuery): Promise<Paginated<Enquiry>> {
  assertCan(actor, "enquiries:view");
  const params: unknown[] = [];
  const where = filterSql(actor, options, params);
  const offset = (options.page - 1) * ADMIN_PAGE_SIZE;
  const [rows, count] = await Promise.all([
    query<EnquiryRow>(`${selectEnquiry} ${where} order by e.created_at desc limit ${ADMIN_PAGE_SIZE} offset ${offset}`, params),
    queryOne<CountRow>(`select count(*)::int as total from ${CONTACT_ENQUIRIES_TABLE} e ${where}`, params),
  ]);
  return { items: rows.map(toEnquiry), total: count?.total ?? 0, page: options.page, pageSize: ADMIN_PAGE_SIZE };
}

export async function exportEnquiries(actor: AdminActor, filters: EnquiryFilters): Promise<Enquiry[]> {
  assertCan(actor, "enquiries:export");
  const params: unknown[] = [];
  const rows = await query<EnquiryRow>(
    `${selectEnquiry} ${filterSql(actor, filters, params)} order by e.created_at desc limit ${EXPORT_LIMIT}`,
    params,
  );
  return rows.map(toEnquiry);
}

/** Enquiries per status (spam included), plus everything but spam. */
export async function countEnquiriesByStatus(actor: AdminActor): Promise<EnquiryCounts> {
  assertCan(actor, "enquiries:view");
  const rows = await query<{ status: EnquiryStatus; total: number }>(
    `select status, count(*)::int as total from ${CONTACT_ENQUIRIES_TABLE} group by status`,
  );
  const counts = Object.fromEntries([...ENQUIRY_STATUSES, "all"].map((status) => [status, 0])) as EnquiryCounts;
  for (const row of rows) {
    counts[row.status] = row.total;
    if (row.status !== "spam") counts.all += row.total;
  }
  return counts;
}

export async function getEnquiry(actor: AdminActor, id: string): Promise<Enquiry | null> {
  assertCan(actor, "enquiries:view");
  const row = await queryOne<EnquiryRow>(`${selectEnquiry} where e.id = $1`, [id]);
  return row ? toEnquiry(row) : null;
}

/** The enquiry page: the enquiry, its team notes and its history. */
export async function getEnquiryDetail(actor: AdminActor, id: string): Promise<EnquiryDetail | null> {
  assertCan(actor, "enquiries:view");
  const [enquiry, notes, activity, attachments] = await Promise.all([
    getEnquiry(actor, id),
    query<RecordNoteRow>(
      `select n.id, n.author_id, n.body, n.created_at, u.name as author_name
       from ${ENQUIRY_NOTES_TABLE} n left join ${USERS_TABLE} u on u.id = n.author_id
       where n.enquiry_id = $1 order by n.created_at desc`,
      [id],
    ),
    listRecordActivity(ENTITY, id, 20),
    listEnquiryAttachments(actor, id),
  ]);
  return enquiry ? { enquiry, notes: notes.map(toRecordNote), activity, attachments } : null;
}

/** Files the sender attached, oldest first. */
export async function listEnquiryAttachments(actor: AdminActor, enquiryId: string): Promise<EnquiryAttachment[]> {
  assertCan(actor, "enquiries:view");
  const rows = await query<EnquiryAttachmentRow>(
    `select * from ${ENQUIRY_ATTACHMENTS_TABLE} where enquiry_id = $1 order by created_at, filename`,
    [enquiryId],
  );
  return rows.map(toEnquiryAttachment);
}

/** Signed, 10-minute download link for one attachment, or null when it isn't this enquiry's. */
export async function getEnquiryAttachmentUrl(actor: AdminActor, enquiryId: string, attachmentId: string): Promise<string | null> {
  assertCan(actor, "enquiries:view");
  const row = await queryOne<EnquiryAttachmentRow>(`select * from ${ENQUIRY_ATTACHMENTS_TABLE} where id = $1 and enquiry_id = $2`, [attachmentId, enquiryId]);
  return row ? signedDownloadUrl(privateBucket(), row.path, row.filename) : null;
}

export async function setEnquiryStatus(actor: AdminActor, id: string, status: EnquiryStatus): Promise<void> {
  assertCan(actor, "enquiries:edit");
  await transaction(async (client) => {
    const row = await queryOne<{ name: string }>(
      `update ${CONTACT_ENQUIRIES_TABLE}
       set status = $2, status_changed_by = $3, status_changed_at = now()
       where id = $1 returning name`,
      [id, status, actor.userId],
      client,
    );
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, {
      action: "status",
      entityType: ENTITY,
      entityId: id,
      summary: `Marked the enquiry from ${row.name} as ${enquiryStatusLabels[status].toLowerCase()}`,
      metadata: { status },
    });
  });
}

export async function assignEnquiry(actor: AdminActor, id: string, userId: string | null): Promise<void> {
  assertCan(actor, "enquiries:edit");
  await transaction(async (client) => {
    const assignee = userId ? await queryOne<{ name: string }>(`select name from ${USERS_TABLE} where id = $1`, [userId], client) : null;
    if (userId && !assignee) throw new NotFoundError("That person no longer has an account.");
    const row = await queryOne<{ name: string }>(
      `update ${CONTACT_ENQUIRIES_TABLE} set assigned_to = $2 where id = $1 returning name`,
      [id, userId],
      client,
    );
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, {
      action: "assign",
      entityType: ENTITY,
      entityId: id,
      summary: assignee ? `Assigned the enquiry from ${row.name} to ${assignee.name}` : `Unassigned the enquiry from ${row.name}`,
    });
    if (userId) {
      await notify(
        client,
        { userIds: [userId], except: actor.userId },
        { type: "enquiry_assigned", title: `${actor.name} assigned you an enquiry`, message: row.name, link: `/admin/enquiries/${id}` },
      );
    }
  });
}

export async function addEnquiryNote(actor: AdminActor, enquiryId: string, body: string): Promise<void> {
  assertCan(actor, "enquiries:edit");
  await transaction(async (client) => {
    const enquiry = await queryOne<{ name: string }>(`select name from ${CONTACT_ENQUIRIES_TABLE} where id = $1`, [enquiryId], client);
    if (!enquiry) throw new NotFoundError();
    await query(`insert into ${ENQUIRY_NOTES_TABLE} (enquiry_id, author_id, body) values ($1, $2, $3)`, [enquiryId, actor.userId, body], client);
    await logActivity(client, actor, { action: "note", entityType: ENTITY, entityId: enquiryId, summary: `Added a note to the enquiry from ${enquiry.name}` });
  });
}

/** People remove their own notes; admins can remove anyone's. */
export async function deleteEnquiryNote(actor: AdminActor, noteId: string): Promise<void> {
  assertCan(actor, "enquiries:edit");
  const row = await queryOne<{ id: string }>(
    `delete from ${ENQUIRY_NOTES_TABLE} where id = $1 and (author_id = $2 or $3) returning id`,
    [noteId, actor.userId, actor.role === "admin"],
  );
  if (!row) throw new NotFoundError("That note no longer exists, or isn't yours to remove.");
}

export async function deleteEnquiry(actor: AdminActor, id: string): Promise<void> {
  assertCan(actor, "enquiries:delete");
  const paths = await transaction(async (client) => {
    const files = await query<{ path: string }>(`select path from ${ENQUIRY_ATTACHMENTS_TABLE} where enquiry_id = $1`, [id], client);
    const row = await queryOne<{ name: string }>(`delete from ${CONTACT_ENQUIRIES_TABLE} where id = $1 returning name`, [id], client);
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, { action: "delete", entityType: ENTITY, entityId: id, summary: `Deleted enquiry from ${row.name}` });
    return files.map((file) => file.path);
  });
  await removeObjects(privateBucket(), paths).catch((error) => console.error("[enquiries] attachment cleanup failed", error));
}

/** A one-time upload URL for an attachment in the private bucket, under a fresh folder so names never clash. */
export async function createEnquiryUpload(filename: string): Promise<SignedUpload> {
  const safeName = filename.replace(/[^\w.-]+/g, "-").replace(/^-+|-+$/g, "").slice(-120) || "attachment";
  return createSignedUpload(privateBucket(), `enquiries/${randomUUID()}/${safeName}`);
}

/**
 * Saves an enquiry from a public form. A real one shows up as "new" and everyone who handles the inbox is told;
 * one that reads like a sales pitch is filed under spam with the reasons, quietly.
 */
export async function createEnquiry(input: NewEnquiry, sender: EnquirySender): Promise<ReceivedEnquiry> {
  const recent = await queryOne<CountRow>(
    `select count(*)::int as total from ${CONTACT_ENQUIRIES_TABLE}
     where ip_hash = $1 and created_at > now() - interval '1 hour'`,
    [sender.ipHash],
  );
  if ((recent?.total ?? 0) >= HOURLY_LIMIT) {
    throw new ConflictError("You've sent a few enquiries already. Please email us directly and we'll pick it up.");
  }
  const files = await Promise.all(input.attachments.map((file) => objectInfo(privateBucket(), file.path)));
  if (files.some((file) => !file)) {
    throw new ConflictError("One of your files didn't finish uploading. Please attach it again.", "attachments");
  }
  const quote = input.source === "quote";
  const screen = screenEnquiry(input);
  return transaction(async (client) => {
    const row = await queryOne<{ id: string; reference: string; created_at: Date }>(
      `insert into ${CONTACT_ENQUIRIES_TABLE}
         (name, email, company, website, service_label, timing, budget, message, source, ip_hash, user_agent, status, screen_note)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) returning id, reference, created_at`,
      [
        input.name,
        input.email,
        input.company,
        input.website,
        input.needs.length ? input.needs.join(", ") : null,
        input.timing,
        input.budget ?? null,
        input.message,
        input.source,
        sender.ipHash,
        sender.userAgent?.slice(0, 300) ?? null,
        screen.outreach ? "spam" : "new",
        screen.outreach ? screen.signs.join(" · ") : null,
      ],
      client,
    );
    if (!row) throw new Error("Insert returned no row");
    for (const [i, file] of input.attachments.entries()) {
      await query(
        `insert into ${ENQUIRY_ATTACHMENTS_TABLE} (enquiry_id, path, filename, mime_type, size_bytes) values ($1, $2, $3, $4, $5)`,
        [row.id, file.path, file.filename, files[i]!.mimeType, Math.max(files[i]!.size, 1)],
        client,
      );
    }
    const received = { id: row.id, reference: row.reference, createdAt: row.created_at };
    if (screen.outreach) return { ...received, outreach: true };
    const about = [input.needs.join(", "), quote ? input.budget : null].filter(Boolean).join(" · ");
    await notify(
      client,
      { permission: "enquiries:view" },
      {
        type: "enquiry",
        title: quote ? `New quote request from ${input.name}` : `New enquiry from ${input.name}`,
        message: input.company ?? (about || input.email),
        link: `/admin/enquiries/${row.id}`,
      },
    );
    return { ...received, outreach: false };
  });
}
