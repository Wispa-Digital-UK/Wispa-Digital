import "server-only";
import { ADMIN_PAGE_SIZE } from "@/config/admin-nav";
import { INVOICE_DUE_DAYS, defaultInvoiceNotes, paymentMethodLabels } from "@/config/billing";
import { formatPounds, isoDateIn, priceLines, roundMoney } from "@/lib/billing";
import { invoiceLink, newPublicToken } from "@/lib/billing-links";
import { query, queryOne, transaction } from "@/lib/db";
import { canSendEmail, invoiceEmail, reminderEmail } from "@/lib/email";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { assertPortalCan } from "@/lib/portal-permissions";
import { formatDate } from "@/lib/utils";
import { INVOICE_STATE_SQL, INVOICES_TABLE, PAYMENTS_TABLE, PROPOSALS_TABLE, toInvoice, toPayment } from "@/models/billing";
import { CLIENT_CONTACTS_TABLE, CLIENTS_TABLE, LEADS_TABLE } from "@/models/crm";
import { toClientInvoice, toClientInvoiceSummary } from "@/models/portal";
import { USERS_TABLE } from "@/models/system";
import { listRecordActivity, logActivity } from "@/services/activity-log";
import { convertLeadToClient } from "@/services/leads";
import { notify, notifyClient } from "@/services/notifications";
import { projectOfClient } from "@/services/project-links";
import { sendLoggedEmail } from "@/services/emails";
import { getBillingSender } from "@/services/site-settings";
import type { AdminActor, PortalActor } from "@/types/auth";
import type { Paginated } from "@/types/content";
import type { CountRow, Queryable } from "@/types/db";
import type { Invoice, InvoiceRow, InvoiceStatus, PaymentRow } from "@/types/models/billing";
import type { ClientInvoice, ClientInvoiceSummary } from "@/types/models/portal";
import type { InvoiceDetail, InvoiceFilters, InvoiceQuery, RevenueStats, SendResult } from "@/types/services";
import type { InvoiceInput, PaymentInput } from "@/types/validations";

const ENTITY = "invoice";

/** Most rows a CSV export returns. */
const EXPORT_LIMIT = 5000;

const selectInvoice = `
  select i.*, i.issue_date::text as issue_date, i.due_date::text as due_date, ${INVOICE_STATE_SQL} as state,
    u.name as created_by_name, p.number as proposal_number
  from ${INVOICES_TABLE} i
  left join ${USERS_TABLE} u on u.id = i.created_by
  left join ${PROPOSALS_TABLE} p on p.id = i.proposal_id`;

function filterSql(filters: InvoiceFilters, params: unknown[]): string {
  const where: string[] = [];
  const add = (value: unknown) => {
    params.push(value);
    return `$${params.length}`;
  };
  if (filters.search) {
    const term = add(`%${filters.search}%`);
    where.push(`(i.number ilike ${term} or i.customer_name ilike ${term} or i.customer_company ilike ${term})`);
  }
  if (filters.status) where.push(`${INVOICE_STATE_SQL} = ${add(filters.status)}`);
  if (filters.clientId) where.push(`i.client_id = ${add(filters.clientId)}`);
  if (filters.projectId) where.push(`i.project_id = ${add(filters.projectId)}`);
  return where.length ? `where ${where.join(" and ")}` : "";
}

export async function listInvoices(actor: AdminActor, options: InvoiceQuery, pageSize = ADMIN_PAGE_SIZE): Promise<Paginated<Invoice>> {
  assertCan(actor, "invoices:view");
  const params: unknown[] = [];
  const where = filterSql(options, params);
  const offset = (options.page - 1) * pageSize;
  const [rows, count] = await Promise.all([
    query<InvoiceRow>(`${selectInvoice} ${where} order by i.issue_date desc, i.created_at desc limit ${pageSize} offset ${offset}`, params),
    queryOne<CountRow>(`select count(*)::int as total from ${INVOICES_TABLE} i ${where}`, params),
  ]);
  return { items: rows.map(toInvoice), total: count?.total ?? 0, page: options.page, pageSize };
}

export async function exportInvoices(actor: AdminActor, filters: InvoiceFilters): Promise<Invoice[]> {
  assertCan(actor, "invoices:export");
  const params: unknown[] = [];
  const rows = await query<InvoiceRow>(
    `${selectInvoice} ${filterSql(filters, params)} order by i.issue_date desc, i.created_at desc limit ${EXPORT_LIMIT}`,
    params,
  );
  return rows.map(toInvoice);
}

/** Money in and money owed, for the dashboard and the invoices page. */
export async function getRevenueStats(actor: AdminActor): Promise<RevenueStats> {
  assertCan(actor, "invoices:view");
  const row = await queryOne<{ paid: string; outstanding: string; overdue_count: number; overdue_value: string; draft_count: number }>(
    `select
       (select coalesce(sum(amount), 0) from ${PAYMENTS_TABLE} where paid_on >= date_trunc('month', current_date)) as paid,
       coalesce(sum(total - amount_paid) filter (where status = 'sent'), 0) as outstanding,
       count(*) filter (where status = 'sent' and due_date < current_date)::int as overdue_count,
       coalesce(sum(total - amount_paid) filter (where status = 'sent' and due_date < current_date), 0) as overdue_value,
       count(*) filter (where status = 'draft')::int as draft_count
     from ${INVOICES_TABLE}`,
  );
  return {
    paidThisMonth: Number(row?.paid ?? 0),
    outstanding: Number(row?.outstanding ?? 0),
    overdueCount: row?.overdue_count ?? 0,
    overdueValue: Number(row?.overdue_value ?? 0),
    draftCount: row?.draft_count ?? 0,
  };
}

export async function getInvoice(actor: AdminActor, id: string): Promise<Invoice | null> {
  assertCan(actor, "invoices:view");
  const row = await queryOne<InvoiceRow>(`${selectInvoice} where i.id = $1`, [id]);
  return row ? toInvoice(row) : null;
}

const selectPayments = `
  select p.*, p.paid_on::text as paid_on, u.name as created_by_name
  from ${PAYMENTS_TABLE} p left join ${USERS_TABLE} u on u.id = p.created_by
  where p.invoice_id = $1 order by p.paid_on desc, p.created_at desc`;

export async function getInvoiceDetail(actor: AdminActor, id: string): Promise<InvoiceDetail | null> {
  const [invoice, payments, activity] = await Promise.all([
    getInvoice(actor, id),
    query<PaymentRow>(selectPayments, [id]),
    listRecordActivity(ENTITY, id, 30),
  ]);
  return invoice ? { invoice, payments: payments.map(toPayment), activity } : null;
}

/** The client's name and company, and the email to send to (the client's, else a contact's). */
async function customerOf(client: Queryable, clientId: string) {
  const row = await queryOne<{ name: string; company: string | null; email: string | null }>(
    `select c.name, c.company,
       coalesce(c.email, (select k.email from ${CLIENT_CONTACTS_TABLE} k where k.client_id = c.id and k.email is not null
                          order by k.is_primary desc limit 1)) as email
     from ${CLIENTS_TABLE} c where c.id = $1`,
    [clientId],
    client,
  );
  if (!row) throw new ConflictError("That client no longer exists.", "clientId");
  return row;
}

export async function createInvoice(actor: AdminActor, input: InvoiceInput): Promise<string> {
  assertCan(actor, "invoices:create");
  return transaction(async (client) => {
    const customer = await customerOf(client, input.clientId);
    const projectId = await projectOfClient(client, input.projectId, input.clientId);
    const totals = priceLines(input.items, input.discount, input.taxRate);
    const row = await queryOne<{ id: string; number: string }>(
      `insert into ${INVOICES_TABLE}
         (client_id, proposal_id, customer_name, customer_company, customer_email, issue_date, due_date, items,
          subtotal, discount, tax_rate, tax, total, notes, public_token, created_by, project_id)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17) returning id, number`,
      [
        input.clientId,
        input.proposalId,
        customer.name,
        customer.company,
        customer.email,
        input.issueDate,
        input.dueDate,
        JSON.stringify(input.items),
        totals.subtotal,
        totals.discount,
        totals.taxRate,
        totals.tax,
        totals.total,
        input.notes,
        newPublicToken(),
        actor.userId,
        projectId,
      ],
      client,
    );
    if (!row) throw new Error("Insert returned no row");
    await logActivity(client, actor, { action: "create", entityType: ENTITY, entityId: row.id, projectId, summary: `Drafted invoice ${row.number} for ${customer.name}` });
    await logActivity(client, actor, { action: "update", entityType: "client", entityId: input.clientId, summary: `Drafted invoice ${row.number}` });
    return row.id;
  });
}

async function lockInvoice(client: Queryable, id: string) {
  const row = await queryOne<{
    number: string;
    status: InvoiceStatus;
    total: string;
    amount_paid: string;
    client_id: string;
    customer_name: string;
    project_id: string | null;
  }>(
    `select number, status, total, amount_paid, client_id, customer_name, project_id from ${INVOICES_TABLE} where id = $1 for update`,
    [id],
    client,
  );
  if (!row) throw new NotFoundError();
  return row;
}

/** Changes an invoice before any money has come in. */
export async function updateInvoice(actor: AdminActor, id: string, input: InvoiceInput): Promise<void> {
  assertCan(actor, "invoices:edit");
  await transaction(async (client) => {
    const before = await lockInvoice(client, id);
    if (before.status === "paid" || before.status === "cancelled" || Number(before.amount_paid) > 0) {
      throw new ConflictError("Invoices with payments, or that are paid or cancelled, can’t be changed. Cancel it and issue a new one.");
    }
    const customer = await customerOf(client, input.clientId);
    const projectId = await projectOfClient(client, input.projectId, input.clientId);
    const totals = priceLines(input.items, input.discount, input.taxRate);
    await query(
      `update ${INVOICES_TABLE} set client_id = $2, customer_name = $3, customer_company = $4, customer_email = $5, issue_date = $6,
         due_date = $7, items = $8, subtotal = $9, discount = $10, tax_rate = $11, tax = $12, total = $13, notes = $14, project_id = $15
       where id = $1`,
      [
        id,
        input.clientId,
        customer.name,
        customer.company,
        customer.email,
        input.issueDate,
        input.dueDate,
        JSON.stringify(input.items),
        totals.subtotal,
        totals.discount,
        totals.taxRate,
        totals.tax,
        totals.total,
        input.notes,
        projectId,
      ],
      client,
    );
    await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: id, projectId, summary: `Edited invoice ${before.number}` });
  });
}

/** Only drafts without payments go; anything that was sent is cancelled instead, to keep the numbering whole. */
export async function deleteInvoice(actor: AdminActor, id: string): Promise<void> {
  assertCan(actor, "invoices:delete");
  await transaction(async (client) => {
    const before = await lockInvoice(client, id);
    if (before.status !== "draft" || Number(before.amount_paid) > 0) {
      throw new ConflictError("Only unpaid drafts can be deleted. Cancel this invoice instead.");
    }
    await query(`delete from ${INVOICES_TABLE} where id = $1`, [id], client);
    await logActivity(client, actor, { action: "delete", entityType: ENTITY, entityId: id, summary: `Deleted draft invoice ${before.number}` });
  });
}

export async function cancelInvoice(actor: AdminActor, id: string): Promise<void> {
  assertCan(actor, "invoices:edit");
  await transaction(async (client) => {
    const before = await lockInvoice(client, id);
    if (before.status === "paid") throw new ConflictError("A paid invoice can’t be cancelled.");
    if (before.status === "cancelled") return;
    await query(`update ${INVOICES_TABLE} set status = 'cancelled' where id = $1`, [id], client);
    await logActivity(client, actor, { action: "cancel", entityType: ENTITY, entityId: id, summary: `Cancelled invoice ${before.number}` });
  });
}

/** Makes a draft invoice from an accepted proposal. A lead that isn't a client yet becomes one. Returns its id. */
export async function createInvoiceFromProposal(actor: AdminActor, proposalId: string): Promise<string> {
  assertCan(actor, "invoices:create");
  const proposal = await queryOne<{
    status: string;
    number: string;
    lead_id: string | null;
    client_id: string | null;
    items: InvoiceInput["items"];
    discount: string;
    tax_rate: string;
    lead_client_id: string | null;
    project_id: string | null;
  }>(
    `select p.status, p.number, p.lead_id, p.client_id, p.items, p.discount, p.tax_rate, l.client_id as lead_client_id, p.project_id
     from ${PROPOSALS_TABLE} p left join ${LEADS_TABLE} l on l.id = p.lead_id where p.id = $1`,
    [proposalId],
  );
  if (!proposal) throw new NotFoundError();
  if (proposal.status !== "accepted") throw new ConflictError("Only accepted proposals can become invoices.");

  let clientId = proposal.client_id ?? proposal.lead_client_id;
  if (!clientId && proposal.lead_id) clientId = await convertLeadToClient(actor, proposal.lead_id);
  if (!clientId) throw new ConflictError("This proposal isn’t linked to a lead or client any more. Create the invoice by hand.");

  await query(`update ${PROPOSALS_TABLE} set client_id = $2 where id = $1 and client_id is null`, [proposalId, clientId]);
  return createInvoice(actor, {
    clientId,
    proposalId,
    projectId: proposal.project_id,
    issueDate: isoDateIn(0),
    dueDate: isoDateIn(INVOICE_DUE_DAYS),
    items: proposal.items,
    discount: Number(proposal.discount),
    taxRate: Number(proposal.tax_rate),
    notes: `${defaultInvoiceNotes} For proposal ${proposal.number}.`,
  });
}

/** Emails the invoice link when email is set up; either way a draft becomes sent. */
export async function sendInvoice(actor: AdminActor, id: string): Promise<SendResult> {
  assertCan(actor, "invoices:edit");
  const [invoice, sender] = await Promise.all([getInvoice(actor, id), getBillingSender()]);
  if (!invoice) throw new NotFoundError();
  if (invoice.status === "cancelled") throw new ConflictError("This invoice is cancelled.");

  const link = invoiceLink(invoice.publicToken);
  const to = invoice.customer.email;
  const emailed =
    to && canSendEmail()
      ? await sendLoggedEmail(actor, "invoice", invoiceEmail(to, invoice, sender, link), { invoiceId: id, clientId: invoice.clientId, projectId: invoice.projectId })
      : false;

  await transaction(async (client) => {
    await query(`update ${INVOICES_TABLE} set status = case when status = 'draft' then 'sent' else status end, sent_at = now() where id = $1`, [id], client);
    const how = emailed ? `emailed it to ${to}` : "marked it as sent";
    await logActivity(client, actor, { action: "send", entityType: ENTITY, entityId: id, projectId: invoice.projectId, summary: `Sent invoice ${invoice.number}: ${how}` });
    await notifyClient(client, invoice.clientId, {
      type: "invoice",
      title: `Invoice ${invoice.number}`,
      message: `${formatPounds(invoice.balance)} due by ${formatDate(invoice.dueDate)}`,
      link: `/portal/invoices/${id}`,
    });
  });
  return { link, emailed, to };
}

/** Emails a reminder about what is still owed. Without email set up, nothing is recorded and the link comes back. */
export async function sendInvoiceReminder(actor: AdminActor, id: string): Promise<SendResult> {
  assertCan(actor, "invoices:edit");
  const [invoice, sender] = await Promise.all([getInvoice(actor, id), getBillingSender()]);
  if (!invoice) throw new NotFoundError();
  if (invoice.status !== "sent") throw new ConflictError("Reminders are for sent invoices that aren’t paid yet.");

  const link = invoiceLink(invoice.publicToken);
  const to = invoice.customer.email;
  if (!to || !canSendEmail()) return { link, emailed: false, to };
  const emailed = await sendLoggedEmail(actor, "reminder", reminderEmail(to, invoice, sender, link), {
    invoiceId: id,
    clientId: invoice.clientId,
    projectId: invoice.projectId,
  });
  if (emailed) {
    await transaction(async (client) => {
      await query(`update ${INVOICES_TABLE} set last_reminder_at = now() where id = $1`, [id], client);
      await logActivity(client, actor, {
        action: "remind",
        entityType: ENTITY,
        entityId: id,
        projectId: invoice.projectId,
        summary: `Sent a reminder for invoice ${invoice.number} to ${to}`,
      });
    });
  }
  return { link, emailed, to };
}

/** Records money received. When it covers the total the invoice is paid and the team is told. */
export async function recordPayment(actor: AdminActor, invoiceId: string, input: PaymentInput): Promise<void> {
  assertCan(actor, "invoices:edit");
  await transaction(async (client) => {
    const invoice = await lockInvoice(client, invoiceId);
    if (invoice.status === "cancelled") throw new ConflictError("This invoice is cancelled.");
    if (invoice.status === "paid") throw new ConflictError("This invoice is already paid in full.");
    const balance = roundMoney(Number(invoice.total) - Number(invoice.amount_paid));
    if (input.amount > balance) throw new ConflictError(`That’s more than the ${formatPounds(balance)} still owed.`, "amount");

    await query(
      `insert into ${PAYMENTS_TABLE} (invoice_id, amount, method, paid_on, reference, created_by) values ($1, $2, $3, $4, $5, $6)`,
      [invoiceId, input.amount, input.method, input.paidOn, input.reference, actor.userId],
      client,
    );
    const paidInFull = input.amount >= balance;
    await query(
      `update ${INVOICES_TABLE} set amount_paid = amount_paid + $2,
         status = case when $3 then 'paid' else status end, paid_at = case when $3 then now() else paid_at end
       where id = $1`,
      [invoiceId, input.amount, paidInFull],
      client,
    );
    const how = paymentMethodLabels[input.method].toLowerCase();
    await logActivity(client, actor, {
      action: "payment",
      entityType: ENTITY,
      entityId: invoiceId,
      projectId: invoice.project_id,
      summary: `Recorded ${formatPounds(input.amount)} by ${how} on invoice ${invoice.number}${paidInFull ? ": paid in full" : ""}`,
    });
    await notifyClient(client, invoice.client_id, {
      type: "invoice",
      title: paidInFull ? `Invoice ${invoice.number} is paid. Thank you!` : `We received ${formatPounds(input.amount)} for invoice ${invoice.number}`,
      message: paidInFull ? "Nothing more to pay on it." : `${formatPounds(roundMoney(balance - input.amount))} left to pay.`,
      link: `/portal/invoices/${invoiceId}`,
    });
    if (paidInFull) {
      await notify(
        client,
        { permission: "invoices:edit", except: actor.userId },
        { type: "invoice", title: `${invoice.number} is paid`, message: `${invoice.customer_name} · ${formatPounds(Number(invoice.total))}`, link: `/admin/invoices/${invoiceId}` },
      );
    }
  });
}

/** The one-click case: the whole balance arrived today by bank transfer. */
export async function markInvoicePaid(actor: AdminActor, id: string): Promise<string> {
  const invoice = await getInvoice(actor, id);
  if (!invoice) throw new NotFoundError();
  if (!invoice.balance) throw new ConflictError(invoice.status === "paid" ? "This invoice is already paid in full." : "There’s nothing owed on this invoice.");
  await recordPayment(actor, id, { amount: invoice.balance, method: "bank_transfer", paidOn: isoDateIn(0), reference: null });
  return invoice.number;
}

/** Removes a payment recorded by mistake; a paid invoice goes back to sent. */
export async function deletePayment(actor: AdminActor, paymentId: string): Promise<void> {
  assertCan(actor, "invoices:edit");
  await transaction(async (client) => {
    const payment = await queryOne<{ invoice_id: string; amount: string }>(
      `delete from ${PAYMENTS_TABLE} where id = $1 returning invoice_id, amount`,
      [paymentId],
      client,
    );
    if (!payment) throw new NotFoundError();
    const invoice = await queryOne<{ number: string }>(
      `update ${INVOICES_TABLE} set amount_paid = greatest(amount_paid - $2, 0),
         status = case when status = 'paid' then case when sent_at is null then 'draft' else 'sent' end else status end,
         paid_at = case when status = 'paid' then null else paid_at end
       where id = $1 returning number`,
      [payment.invoice_id, payment.amount],
      client,
    );
    await logActivity(client, actor, {
      action: "delete",
      entityType: ENTITY,
      entityId: payment.invoice_id,
      summary: `Removed a ${formatPounds(Number(payment.amount))} payment from invoice ${invoice?.number ?? ""}`.trim(),
    });
  });
}

/** A sent invoice by its link. Drafts aren't shown. */
export async function getPublicInvoice(token: string): Promise<Invoice | null> {
  const row = await queryOne<InvoiceRow>(`${selectInvoice} where i.public_token = $1 and i.status <> 'draft'`, [token]);
  return row ? toInvoice(row) : null;
}

// --- The client's side: the portal ---------------------------------------------

/** The client's invoices once sent, newest first, keeping only what is printed on them or owed. */
export async function listClientInvoices(actor: PortalActor): Promise<ClientInvoiceSummary[]> {
  assertPortalCan(actor, "finance");
  const rows = await query<InvoiceRow>(`${selectInvoice} where i.client_id = $1 and i.status <> 'draft' order by i.issue_date desc, i.created_at desc`, [
    actor.clientId,
  ]);
  return rows.map((row) => toClientInvoiceSummary(toInvoice(row)));
}

/** One of the client's sent invoices with its payments, or null when it isn't theirs. */
export async function getClientInvoice(actor: PortalActor, id: string): Promise<ClientInvoice | null> {
  assertPortalCan(actor, "finance");
  const [row, payments] = await Promise.all([
    queryOne<InvoiceRow>(`${selectInvoice} where i.id = $1 and i.client_id = $2 and i.status <> 'draft'`, [id, actor.clientId]),
    query<PaymentRow>(
      `select p.id, p.invoice_id, p.amount, p.method, p.paid_on::text as paid_on, p.reference, p.created_at from ${PAYMENTS_TABLE} p
       join ${INVOICES_TABLE} i on i.id = p.invoice_id
       where p.invoice_id = $1 and i.client_id = $2 and i.status <> 'draft' order by p.paid_on desc, p.created_at desc`,
      [id, actor.clientId],
    ),
  ]);
  return row ? toClientInvoice(toInvoice(row), payments.map(toPayment)) : null;
}
