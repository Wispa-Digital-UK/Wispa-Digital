import "server-only";
import { ADMIN_PAGE_SIZE } from "@/config/admin-nav";
import { query, queryOne, transaction } from "@/lib/db";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { CONTACT_ENQUIRIES_TABLE, toEnquiry } from "@/models/inbox";
import { USERS_TABLE } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import type { AdminActor } from "@/types/auth";
import type { Paginated } from "@/types/content";
import type { CountRow } from "@/types/db";
import type { Enquiry, EnquiryRow, EnquiryStatus } from "@/types/models/inbox";
import type { EnquiryQuery, EnquirySender, NewEnquiry } from "@/types/services";

const ENTITY = "contact_enquiry";

/** Enquiries one visitor can send in an hour before the form asks them to email instead. */
const HOURLY_LIMIT = 5;

const selectEnquiry = `
  select e.*, u.name as handled_by_name
  from ${CONTACT_ENQUIRIES_TABLE} e
  left join ${USERS_TABLE} u on u.id = e.handled_by`;

export async function listEnquiries(
  actor: AdminActor,
  options: EnquiryQuery,
): Promise<Paginated<Enquiry>> {
  assertCan(actor, "inbox:manage");
  const params: unknown[] = [];
  let where = "";
  if (options.status) {
    params.push(options.status);
    where = `where e.status = $1`;
  }
  const offset = (options.page - 1) * ADMIN_PAGE_SIZE;
  const [rows, count] = await Promise.all([
    query<EnquiryRow>(`${selectEnquiry} ${where} order by e.created_at desc limit ${ADMIN_PAGE_SIZE} offset ${offset}`, params),
    queryOne<CountRow>(`select count(*)::int as total from ${CONTACT_ENQUIRIES_TABLE} e ${where}`, params),
  ]);
  return { items: rows.map(toEnquiry), total: count?.total ?? 0, page: options.page, pageSize: ADMIN_PAGE_SIZE };
}

export async function getEnquiry(actor: AdminActor, id: string): Promise<Enquiry | null> {
  assertCan(actor, "inbox:manage");
  const row = await queryOne<EnquiryRow>(`${selectEnquiry} where e.id = $1`, [id]);
  return row ? toEnquiry(row) : null;
}

export async function setEnquiryStatus(actor: AdminActor, id: string, status: EnquiryStatus): Promise<void> {
  assertCan(actor, "inbox:manage");
  await transaction(async (client) => {
    const row = await queryOne<{ name: string }>(
      `update ${CONTACT_ENQUIRIES_TABLE}
       set status = $2, handled_by = case when $2 = 'handled' then $3::uuid end,
           handled_at = case when $2 = 'handled' then now() end
       where id = $1 returning name`,
      [id, status, actor.userId],
      client,
    );
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, {
      action: "status",
      entityType: ENTITY,
      entityId: id,
      summary: `Marked enquiry from ${row.name} as ${status}`,
    });
  });
}

export async function deleteEnquiry(actor: AdminActor, id: string): Promise<void> {
  assertCan(actor, "inbox:manage");
  await transaction(async (client) => {
    const row = await queryOne<{ name: string }>(`delete from ${CONTACT_ENQUIRIES_TABLE} where id = $1 returning name`, [id], client);
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, { action: "delete", entityType: ENTITY, entityId: id, summary: `Deleted enquiry from ${row.name}` });
  });
}

/** Saves an enquiry from the public contact form; it shows up as "new" in the admin inbox and dashboard. */
export async function createEnquiry(input: NewEnquiry, sender: EnquirySender): Promise<void> {
  const recent = await queryOne<CountRow>(
    `select count(*)::int as total from ${CONTACT_ENQUIRIES_TABLE}
     where ip_hash = $1 and created_at > now() - interval '1 hour'`,
    [sender.ipHash],
  );
  if ((recent?.total ?? 0) >= HOURLY_LIMIT) {
    throw new ConflictError("You've sent a few enquiries already. Please email us directly and we'll pick it up.");
  }
  await query(
    `insert into ${CONTACT_ENQUIRIES_TABLE}
       (name, email, company, website, service_label, timing, message, ip_hash, user_agent)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      input.name,
      input.email,
      input.company,
      input.website,
      input.needs.length ? input.needs.join(", ") : null,
      input.timing,
      input.message,
      sender.ipHash,
      sender.userAgent?.slice(0, 300) ?? null,
    ],
  );
}
