import "server-only";
import { leadStages } from "@/config/crm";
import { query, queryOne, transaction } from "@/lib/db";
import { canSendEmail, enquiryAlertEmail, enquiryReceivedEmail, replyEmail, sendEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { EMAIL_LOG_TABLE, toEmailLog } from "@/models/email";
import { CONTACT_ENQUIRIES_TABLE } from "@/models/inbox";
import { CLIENTS_TABLE, LEADS_TABLE } from "@/models/crm";
import { USERS_TABLE } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import { getBillingSender } from "@/services/site-settings";
import type { AdminActor, Permission } from "@/types/auth";
import type { EmailKind, EmailLinks, EmailLog, EmailLogRow } from "@/types/models/email";
import type { EmailMessage, EmailOwner, EmailOwnerKind, NewEnquiry, ReceivedEnquiry } from "@/types/services";
import type { ReplyInput } from "@/types/validations";

/** Who may see each record's emails, and the column that links an email to it. */
const owners: Record<EmailOwnerKind, { column: keyof EmailLinks; view: Permission; edit: Permission }> = {
  enquiry: { column: "enquiryId", view: "enquiries:view", edit: "enquiries:edit" },
  lead: { column: "leadId", view: "leads:view", edit: "leads:edit" },
  client: { column: "clientId", view: "clients:view", edit: "clients:edit" },
  proposal: { column: "proposalId", view: "proposals:view", edit: "proposals:edit" },
  invoice: { column: "invoiceId", view: "invoices:view", edit: "invoices:edit" },
};

const columns: Record<keyof EmailLinks, string> = {
  enquiryId: "enquiry_id",
  leadId: "lead_id",
  clientId: "client_id",
  proposalId: "proposal_id",
  invoiceId: "invoice_id",
};

/**
 * Sends an email through Resend and records the attempt, sent or failed, against every record it
 * belongs to. Logging never fails the send. Returns whether Resend took it.
 */
export async function sendLoggedEmail(actor: AdminActor | null, kind: EmailKind, message: EmailMessage, links: EmailLinks): Promise<boolean> {
  const result = await sendEmail(message);
  await query(
    `insert into ${EMAIL_LOG_TABLE}
       (kind, to_email, subject, body, status, resend_id, error, enquiry_id, lead_id, client_id, proposal_id, invoice_id, sent_by)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
    [
      kind,
      message.to,
      message.subject,
      message.text,
      result.ok ? "sent" : "failed",
      result.id,
      result.error,
      links.enquiryId ?? null,
      links.leadId ?? null,
      links.clientId ?? null,
      links.proposalId ?? null,
      links.invoiceId ?? null,
      actor?.userId ?? null,
    ],
  ).catch((error) => console.error("[email] could not log the email", error));
  return result.ok;
}

/**
 * After a real enquiry is saved: the sender gets a confirmation with their reference, and the team an alert
 * at ADMIN_NOTIFY_EMAIL, or the site's contact email when that isn't set. Both are logged against the
 * enquiry. Skips sales pitches and does nothing without email set up; never throws.
 */
export async function sendEnquiryEmails(received: ReceivedEnquiry, enquiry: NewEnquiry): Promise<void> {
  if (received.outreach || !canSendEmail()) return;
  try {
    const sender = await getBillingSender();
    const team = env().ADMIN_NOTIFY_EMAIL || sender.email;
    const links = { enquiryId: received.id };
    await Promise.all([
      sendLoggedEmail(null, "auto_reply", enquiryReceivedEmail(enquiry, received, sender), links),
      team ? sendLoggedEmail(null, "enquiry_alert", enquiryAlertEmail(team, enquiry, received, sender), links) : null,
    ]);
  } catch (error) {
    console.error("[email] enquiry emails failed", error);
  }
}

/** A record's emails, newest first. */
export async function listEmails(actor: AdminActor, owner: EmailOwner, limit = 20): Promise<EmailLog[]> {
  const { column, view } = owners[owner.kind];
  assertCan(actor, view);
  const rows = await query<EmailLogRow>(
    `select e.id, e.kind, e.to_email, e.subject, e.body, e.status, e.resend_id, e.error, e.created_at, u.name as sent_by_name
     from ${EMAIL_LOG_TABLE} e left join ${USERS_TABLE} u on u.id = e.sent_by
     where e.${columns[column]} = $1 order by e.created_at desc limit ${limit}`,
    [owner.id],
  );
  return rows.map(toEmailLog);
}

/** Who a reply goes to, and the records it is logged against. */
async function recipient(owner: EmailOwner): Promise<{ name: string; email: string | null; links: EmailLinks }> {
  if (owner.kind === "enquiry") {
    const row = await queryOne<{ name: string; email: string; lead_id: string | null }>(
      `select name, email, lead_id from ${CONTACT_ENQUIRIES_TABLE} where id = $1`,
      [owner.id],
    );
    if (!row) throw new NotFoundError();
    return { name: row.name, email: row.email, links: { enquiryId: owner.id, leadId: row.lead_id } };
  }
  if (owner.kind === "lead") {
    const row = await queryOne<{ name: string; email: string | null; client_id: string | null }>(
      `select name, email, client_id from ${LEADS_TABLE} where id = $1`,
      [owner.id],
    );
    if (!row) throw new NotFoundError();
    return { name: row.name, email: row.email, links: { leadId: owner.id, clientId: row.client_id } };
  }
  if (owner.kind === "client") {
    const row = await queryOne<{ name: string; email: string | null }>(`select name, email from ${CLIENTS_TABLE} where id = $1`, [owner.id]);
    if (!row) throw new NotFoundError();
    return { name: row.name, email: row.email, links: { clientId: owner.id } };
  }
  throw new ConflictError("Proposals and invoices are emailed with Send.");
}

/**
 * Emails a written reply to an enquiry, lead or client from the admin; answers go to the site's contact email.
 * It is logged on the record's history; a new enquiry becomes replied and a new lead contacted.
 */
export async function sendReply(actor: AdminActor, owner: EmailOwner, input: ReplyInput): Promise<string> {
  assertCan(actor, owners[owner.kind].edit);
  if (!canSendEmail()) throw new ConflictError("Email isn’t set up yet. Add RESEND_API_KEY and EMAIL_FROM to the environment.");
  const [to, sender] = await Promise.all([recipient(owner), getBillingSender()]);
  if (!to.email) throw new ConflictError(`There’s no email address for ${to.name}. Add one first.`);

  const firstName = to.name.split(/\s+/)[0] ?? to.name;
  const sent = await sendLoggedEmail(actor, "reply", replyEmail(to.email, firstName, input.subject, input.message, actor.name, sender), to.links);
  if (!sent) throw new ConflictError("Resend couldn’t send it. The attempt is in the email history; check the address and try again.");

  await transaction(async (client) => {
    const summary = `Emailed ${to.name}: “${input.subject}”`;
    if (owner.kind === "enquiry") {
      await query(
        `update ${CONTACT_ENQUIRIES_TABLE}
         set status = 'replied', status_changed_by = $2, status_changed_at = now()
         where id = $1 and status in ('new', 'in_progress')`,
        [owner.id, actor.userId],
        client,
      );
      await logActivity(client, actor, { action: "send", entityType: "contact_enquiry", entityId: owner.id, summary });
    }
    if (to.links.leadId) {
      await logActivity(client, actor, { action: "send", entityType: "lead", entityId: to.links.leadId, summary });
      const moved = await queryOne<{ name: string }>(
        `update ${LEADS_TABLE} set stage = 'contacted', stage_changed_at = now() where id = $1 and stage = 'new' returning name`,
        [to.links.leadId],
        client,
      );
      if (moved) {
        await logActivity(client, actor, {
          action: "status",
          entityType: "lead",
          entityId: to.links.leadId,
          summary: `Moved ${moved.name} to ${leadStages.contacted.label} after an email`,
        });
      }
    }
    if (owner.kind === "client") await logActivity(client, actor, { action: "send", entityType: "client", entityId: owner.id, summary });
  });
  return to.email;
}
