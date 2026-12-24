import "server-only";
import { ADMIN_PAGE_SIZE } from "@/config/admin-nav";
import { leadStages } from "@/config/crm";
import { query, queryOne, transaction } from "@/lib/db";
import { canSendEmail, deliverableReadyEmail, enquiryAlertEmail, enquiryReceivedEmail, plainTextHtml, replyEmail, sendEmail, teamAlertEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { EMAIL_LOG_TABLE, toEmailLog } from "@/models/email";
import { CONTACT_ENQUIRIES_TABLE } from "@/models/inbox";
import { CLIENT_CONTACTS_TABLE, CLIENTS_TABLE, LEADS_TABLE } from "@/models/crm";
import { PROJECT_CONTACTS_TABLE } from "@/models/projects";
import { PORTAL_USERS_TABLE, PROJECTS_TABLE } from "@/models/portal";
import { USERS_TABLE } from "@/models/system";
import { logActivity } from "@/services/activity-log";
import { getBillingSender } from "@/services/site-settings";
import type { AdminActor, Permission } from "@/types/auth";
import type { Paginated } from "@/types/content";
import type { CountRow } from "@/types/db";
import type { EmailKind, EmailLinks, EmailLog, EmailLogFilters, EmailLogRow, EmailStats } from "@/types/models/email";
import type { HrEmailTemplateKey } from "@/types/models/hiring";
import type { EmailPreference } from "@/types/models/portal";
import type { DeliverableNotice, EmailMessage, EmailOwner, EmailOwnerKind, NewEnquiry, ProjectRecipientRow, ReceivedEnquiry, TeamAlert } from "@/types/services";
import type { ReplyInput } from "@/types/validations";

/** Who may see each record's emails, and the column that links an email to it. */
const owners: Record<EmailOwnerKind, { column: keyof EmailLinks; view: Permission; edit: Permission }> = {
  enquiry: { column: "enquiryId", view: "enquiries:view", edit: "enquiries:edit" },
  lead: { column: "leadId", view: "leads:view", edit: "leads:edit" },
  client: { column: "clientId", view: "clients:view", edit: "clients:edit" },
  proposal: { column: "proposalId", view: "proposals:view", edit: "proposals:edit" },
  invoice: { column: "invoiceId", view: "invoices:view", edit: "invoices:edit" },
  project: { column: "projectId", view: "projects:view", edit: "projects:edit" },
};

const columns: Record<keyof EmailLinks, string> = {
  enquiryId: "enquiry_id",
  leadId: "lead_id",
  clientId: "client_id",
  proposalId: "proposal_id",
  invoiceId: "invoice_id",
  projectId: "project_id",
  applicationId: "application_id",
  interviewId: "interview_id",
};

/**
 * Sends an email through Resend and records the attempt, sent or failed, against every record it
 * belongs to. Logging never fails the send. Returns whether Resend took it.
 */
export async function sendLoggedEmail(actor: AdminActor | null, kind: EmailKind, message: EmailMessage, links: EmailLinks): Promise<boolean> {
  return (await sendAndLogEmail(actor, kind, message, links)).sent;
}

/** Like sendLoggedEmail, but also returns the log row's id (null if it couldn't be logged), for records that point at their email. */
export async function sendAndLogEmail(
  actor: AdminActor | null,
  kind: EmailKind,
  message: EmailMessage,
  links: EmailLinks,
  templateKey: HrEmailTemplateKey | null = null,
): Promise<{ sent: boolean; id: string | null; error: string | null }> {
  const result = await sendEmail(message);
  const logged = await queryOne<{ id: string }>(
    `insert into ${EMAIL_LOG_TABLE}
       (kind, to_email, subject, body, status, resend_id, error, enquiry_id, lead_id, client_id, proposal_id, invoice_id, project_id, sent_by,
        html, reply_to, last_attempt_at, application_id, interview_id, template_key)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, now(), $17, $18, $19)
     returning id`,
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
      links.projectId ?? null,
      actor?.userId ?? null,
      message.html,
      message.replyTo ?? null,
      links.applicationId ?? null,
      links.interviewId ?? null,
      templateKey,
    ],
  ).catch((error: unknown) => {
    console.error("[email] could not log the email", error);
    return null;
  });
  return { sent: result.ok, id: logged?.id ?? null, error: result.error };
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

/**
 * Emails the team inbox (ADMIN_NOTIFY_EMAIL, or the site's contact email) about something a client did, logged
 * against the records it concerns. Call it after the change is committed; it does nothing without email set up
 * and never throws.
 */
export async function sendTeamAlert(kind: EmailKind, alert: TeamAlert, links: EmailLinks): Promise<void> {
  if (!canSendEmail()) return;
  try {
    const sender = await getBillingSender();
    const team = env().ADMIN_NOTIFY_EMAIL || sender.email;
    if (team) await sendLoggedEmail(null, kind, teamAlertEmail(team, alert, sender), links);
  } catch (error) {
    console.error("[email] team alert failed", error);
  }
}

/** Who client emails about a project go to: its main contact, or the client's own email. */
export async function projectRecipient(projectId: string): Promise<ProjectRecipientRow | null> {
  return queryOne<ProjectRecipientRow>(
    `select coalesce(main.name, c.name) as name, coalesce(main.email, c.email) as email, p.client_id, p.name as project_name
     from ${PROJECTS_TABLE} p
     join ${CLIENTS_TABLE} c on c.id = p.client_id
     left join lateral (
       select cc.name, cc.email from ${PROJECT_CONTACTS_TABLE} pc join ${CLIENT_CONTACTS_TABLE} cc on cc.id = pc.contact_id
       where pc.project_id = p.id and pc.is_main and cc.email is not null
     ) main on true
     where p.id = $1`,
    [projectId],
  );
}

/** The portal_users column behind each email switch on the client's profile. */
const preferenceColumns: Record<EmailPreference, string> = { messages: "email_on_messages", progress: "email_on_progress", meetings: "email_on_meetings" };

/**
 * False when the address is one of the client's portal logins and they turned this kind of email off on their profile.
 * Anyone without a login (a contact the team added) still gets it. Account emails, such as invites, never ask.
 */
export async function emailWanted(clientId: string, email: string, kind: EmailPreference): Promise<boolean> {
  const row = await queryOne<{ off: boolean }>(
    `select exists (
       select 1 from ${PORTAL_USERS_TABLE} pu join ${USERS_TABLE} u on u.id = pu.user_id
       where pu.client_id = $1 and lower(u.email) = lower($2) and not pu.${preferenceColumns[kind]}
     ) as off`,
    [clientId, email],
  );
  return !row?.off;
}

/** Tells a project's main contact (or the client's own email) that a deliverable waits for their review. Never throws. */
export async function sendDeliverableEmail(actor: AdminActor, projectId: string, title: string): Promise<boolean> {
  if (!canSendEmail()) return false;
  try {
    const recipient = await projectRecipient(projectId);
    if (!recipient?.email || !(await emailWanted(recipient.client_id, recipient.email, "progress"))) return false;
    const sender = await getBillingSender();
    const notice: DeliverableNotice = { title, projectName: recipient.project_name, needsReview: true };
    return await sendLoggedEmail(actor, "deliverable", deliverableReadyEmail(recipient.email, recipient.name, notice, sender), { projectId, clientId: recipient.client_id });
  } catch (error) {
    console.error("[email] deliverable email failed", error);
    return false;
  }
}

const selectEmail = `select e.id, e.kind, e.to_email, e.subject, e.body, e.status, e.resend_id, e.error, e.attempts, e.last_attempt_at, e.created_at,
    u.name as sent_by_name
  from ${EMAIL_LOG_TABLE} e left join ${USERS_TABLE} u on u.id = e.sent_by`;

/** Every email the site sent or tried to, newest first, for the Integrations page. */
export async function listEmailLog(actor: AdminActor, filters: EmailLogFilters, page: number, pageSize = ADMIN_PAGE_SIZE): Promise<Paginated<EmailLog>> {
  assertCan(actor, "integrations:view");
  const params: unknown[] = [];
  const where: string[] = [];
  if (filters.status) where.push(`e.status = $${params.push(filters.status)}`);
  if (filters.kind) where.push(`e.kind = $${params.push(filters.kind)}`);
  const clause = where.length ? `where ${where.join(" and ")}` : "";
  const [rows, count] = await Promise.all([
    query<EmailLogRow>(`${selectEmail} ${clause} order by e.created_at desc limit ${pageSize} offset ${(page - 1) * pageSize}`, params),
    queryOne<CountRow>(`select count(*)::int as total from ${EMAIL_LOG_TABLE} e ${clause}`, params),
  ]);
  return { items: rows.map(toEmailLog), total: count?.total ?? 0, page, pageSize };
}

/** Sent and failed in the last 30 days. */
export async function getEmailStats(actor: AdminActor): Promise<EmailStats> {
  assertCan(actor, "integrations:view");
  const row = await queryOne<EmailStats>(
    `select count(*) filter (where status = 'sent')::int as sent, count(*) filter (where status = 'failed')::int as failed
     from ${EMAIL_LOG_TABLE} where created_at > now() - interval '30 days'`,
  );
  return row ?? { sent: 0, failed: 0 };
}

/**
 * Sends a failed email again, exactly as it was, and updates its row: sent (with Resend's id) or still failed with
 * the new reason. Emails logged before the HTML was kept go with their text in a plain frame.
 */
export async function retryEmail(actor: AdminActor, id: string): Promise<boolean> {
  assertCan(actor, "integrations:edit");
  return resendFailedEmail(actor, id, "true");
}

/** Sends a failed email to a candidate again, for whoever can manage applicants. */
export async function retryCandidateEmail(actor: AdminActor, id: string): Promise<boolean> {
  assertCan(actor, "applicants:edit");
  return resendFailedEmail(actor, id, "(application_id is not null or interview_id is not null)");
}

/** The shared part of sending a failed email again; `scope` is a fixed SQL condition on which emails the caller may resend. */
async function resendFailedEmail(actor: AdminActor, id: string, scope: string): Promise<boolean> {
  if (!canSendEmail()) throw new ConflictError("Email isn’t set up: add RESEND_API_KEY and EMAIL_FROM first.");
  const row = await queryOne<{ to_email: string; subject: string; body: string; html: string | null; reply_to: string | null; status: string }>(
    `select to_email, subject, body, html, reply_to, status from ${EMAIL_LOG_TABLE} where id = $1 and ${scope}`,
    [id],
  );
  if (!row) throw new NotFoundError();
  if (row.status !== "failed") throw new ConflictError("Only a failed email can be sent again.");
  const result = await sendEmail({ to: row.to_email, subject: row.subject, text: row.body, html: row.html ?? plainTextHtml(row.body), replyTo: row.reply_to ?? undefined });
  await transaction(async (client) => {
    await query(
      `update ${EMAIL_LOG_TABLE} set status = $2, resend_id = $3, error = $4, attempts = attempts + 1, last_attempt_at = now(), sent_by = coalesce(sent_by, $5)
       where id = $1`,
      [id, result.ok ? "sent" : "failed", result.id, result.error, actor.userId],
      client,
    );
    await logActivity(client, actor, {
      action: "send",
      entityType: "email",
      entityId: id,
      summary: `${result.ok ? "Sent again" : "Tried again, still failing"}: “${row.subject}” to ${row.to_email}`,
    });
  });
  return result.ok;
}

/** Emails to a candidate about their application or one interview, newest first. The caller checks who may see them. */
export async function listCandidateEmailLog(link: { applicationId: string } | { interviewId: string }, limit = 30): Promise<EmailLog[]> {
  const [column, id] = "applicationId" in link ? ["application_id", link.applicationId] : ["interview_id", link.interviewId];
  const rows = await query<EmailLogRow>(`${selectEmail} where e.${column} = $1 order by e.created_at desc limit ${limit}`, [id]);
  return rows.map(toEmailLog);
}

/** A record's emails, newest first. */
export async function listEmails(actor: AdminActor, owner: EmailOwner, limit = 20): Promise<EmailLog[]> {
  const { column, view } = owners[owner.kind];
  assertCan(actor, view);
  const rows = await query<EmailLogRow>(
    `${selectEmail} where e.${columns[column]} = $1 order by e.created_at desc limit ${limit}`,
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
  if (owner.kind === "project") {
    // The chosen contact (or the project's main contact), else the client's own email.
    const row = await queryOne<{ name: string; email: string | null; client_id: string; contact_id: string | null }>(
      `select coalesce(cc.name, c.name) as name, coalesce(cc.email, c.email) as email, p.client_id, cc.id as contact_id
       from ${PROJECTS_TABLE} p
       join ${CLIENTS_TABLE} c on c.id = p.client_id
       left join ${CLIENT_CONTACTS_TABLE} cc on cc.client_id = p.client_id and cc.email is not null and (
         case when $2::uuid is null
           then cc.id = (select pc.contact_id from ${PROJECT_CONTACTS_TABLE} pc where pc.project_id = p.id and pc.is_main)
           else cc.id = $2::uuid end)
       where p.id = $1`,
      [owner.id, owner.contactId ?? null],
    );
    if (!row || (owner.contactId && row.contact_id !== owner.contactId)) throw new NotFoundError();
    return { name: row.name, email: row.email, links: { projectId: owner.id, clientId: row.client_id } };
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
    if (owner.kind === "project") await logActivity(client, actor, { action: "send", entityType: "project", entityId: owner.id, projectId: owner.id, summary });
  });
  return to.email;
}
