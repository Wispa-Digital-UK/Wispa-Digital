import "server-only";
import { ADMIN_PAGE_SIZE } from "@/config/admin-nav";
import { PROPOSAL_VALID_DAYS } from "@/config/billing";
import { leadStages } from "@/config/crm";
import { siteUrl } from "@/config/site";
import { formatPounds, isoDateIn, priceLines } from "@/lib/billing";
import { newPublicToken, proposalLink } from "@/lib/billing-links";
import { query, queryOne, transaction } from "@/lib/db";
import { canSendEmail, proposalEmail } from "@/lib/email";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertCan } from "@/lib/permissions";
import { assertPortalCan } from "@/lib/portal-permissions";
import { INVOICES_TABLE, PROPOSAL_STATE_SQL, PROPOSALS_TABLE, toProposal } from "@/models/billing";
import { toClientActivityActor, toClientProposal, toClientProposalSummary } from "@/models/portal";
import { CLIENT_CONTACTS_TABLE, CLIENTS_TABLE, LEADS_TABLE } from "@/models/crm";
import { USERS_TABLE } from "@/models/system";
import { listRecordActivity, logActivity } from "@/services/activity-log";
import { notify, notifyClient } from "@/services/notifications";
import { sendLoggedEmail, sendTeamAlert } from "@/services/emails";
import { projectOfClient } from "@/services/project-links";
import { getBillingSender } from "@/services/site-settings";
import type { AdminActor, PortalActor } from "@/types/auth";
import type { Paginated } from "@/types/content";
import type { CountRow, Queryable } from "@/types/db";
import type { AnswerableProposalRow, BillingCustomer, Proposal, ProposalRow, ProposalState } from "@/types/models/billing";
import type { ClientProposal, ClientProposalSummary } from "@/types/models/portal";
import { PROPOSAL_STATES } from "@/types/models/billing";
import type { ActivityActor, ProposalCustomers, ProposalDetail, ProposalFilters, ProposalQuery, ProposalStats, SendResult, TeamAlert } from "@/types/services";
import type { ProposalInput } from "@/types/validations";

const ENTITY = "proposal";

/** Most rows a CSV export returns. */
const EXPORT_LIMIT = 5000;

const selectProposal = `
  select p.*, p.valid_until::text as valid_until, ${PROPOSAL_STATE_SQL} as state, u.name as created_by_name,
    (select i.id from ${INVOICES_TABLE} i where i.proposal_id = p.id and i.status <> 'cancelled' order by i.created_at desc limit 1) as invoice_id
  from ${PROPOSALS_TABLE} p left join ${USERS_TABLE} u on u.id = p.created_by`;

function filterSql(filters: ProposalFilters, params: unknown[]): string {
  const where: string[] = [];
  const add = (value: unknown) => {
    params.push(value);
    return `$${params.length}`;
  };
  if (filters.search) {
    const term = add(`%${filters.search}%`);
    where.push(`(p.number ilike ${term} or p.title ilike ${term} or p.customer_name ilike ${term} or p.customer_company ilike ${term})`);
  }
  if (filters.status) where.push(`${PROPOSAL_STATE_SQL} = ${add(filters.status)}`);
  if (filters.clientId) where.push(`p.client_id = ${add(filters.clientId)}`);
  if (filters.projectId) where.push(`p.project_id = ${add(filters.projectId)}`);
  return where.length ? `where ${where.join(" and ")}` : "";
}

export async function listProposals(actor: AdminActor, options: ProposalQuery, pageSize = ADMIN_PAGE_SIZE): Promise<Paginated<Proposal>> {
  assertCan(actor, "proposals:view");
  const params: unknown[] = [];
  const where = filterSql(options, params);
  const offset = (options.page - 1) * pageSize;
  const [rows, count] = await Promise.all([
    query<ProposalRow>(`${selectProposal} ${where} order by p.created_at desc limit ${pageSize} offset ${offset}`, params),
    queryOne<CountRow>(`select count(*)::int as total from ${PROPOSALS_TABLE} p ${where}`, params),
  ]);
  return { items: rows.map(toProposal), total: count?.total ?? 0, page: options.page, pageSize };
}

export async function exportProposals(actor: AdminActor, filters: ProposalFilters): Promise<Proposal[]> {
  assertCan(actor, "proposals:export");
  const params: unknown[] = [];
  const rows = await query<ProposalRow>(`${selectProposal} ${filterSql(filters, params)} order by p.created_at desc limit ${EXPORT_LIMIT}`, params);
  return rows.map(toProposal);
}

/** How many proposals are in each state, and what the open and accepted ones are worth. */
export async function getProposalStats(actor: AdminActor): Promise<ProposalStats> {
  assertCan(actor, "proposals:view");
  const rows = await query<{ state: ProposalState; total: number; value: string }>(
    `select ${PROPOSAL_STATE_SQL} as state, count(*)::int as total, sum(p.total) as value from ${PROPOSALS_TABLE} p group by 1`,
  );
  const counts = Object.fromEntries(PROPOSAL_STATES.map((state) => [state, 0])) as Record<ProposalState, number>;
  let openValue = 0;
  let acceptedValue = 0;
  for (const row of rows) {
    counts[row.state] = row.total;
    if (row.state === "sent" || row.state === "viewed") openValue += Number(row.value);
    if (row.state === "accepted") acceptedValue = Number(row.value);
  }
  return { counts, openValue, acceptedValue };
}

export async function getProposal(actor: AdminActor, id: string): Promise<Proposal | null> {
  assertCan(actor, "proposals:view");
  const row = await queryOne<ProposalRow>(`${selectProposal} where p.id = $1`, [id]);
  return row ? toProposal(row) : null;
}

export async function getProposalDetail(actor: AdminActor, id: string): Promise<ProposalDetail | null> {
  const [proposal, activity] = await Promise.all([getProposal(actor, id), listRecordActivity(ENTITY, id, 30)]);
  return proposal ? { proposal, activity } : null;
}

/** Who a proposal can be for: leads that aren't clients yet, and clients. */
export async function listProposalCustomers(actor: AdminActor): Promise<ProposalCustomers> {
  assertCan(actor, "proposals:create");
  const [leads, clients] = await Promise.all([
    query<{ value: string; label: string }>(
      `select 'lead:' || id as value, case when company is null then name else name || ' · ' || company end as label
       from ${LEADS_TABLE} where client_id is null and stage <> 'lost' order by updated_at desc limit 200`,
    ),
    query<{ value: string; label: string }>(
      `select 'client:' || id as value, case when company is null then name else name || ' · ' || company end as label
       from ${CLIENTS_TABLE} order by status = 'active' desc, name limit 500`,
    ),
  ]);
  return { leads, clients };
}

interface ResolvedCustomer extends BillingCustomer {
  leadId: string | null;
  clientId: string | null;
}

/** The lead or client a proposal is for, with the details written on it. A converted lead brings its client along. */
async function resolveCustomer(client: Queryable, ids: ProposalInput["customer"]): Promise<ResolvedCustomer> {
  if (ids.leadId) {
    const lead = await queryOne<{ name: string; company: string | null; email: string | null; client_id: string | null }>(
      `select name, company, email, client_id from ${LEADS_TABLE} where id = $1`,
      [ids.leadId],
      client,
    );
    if (!lead) throw new ConflictError("That lead no longer exists.", "customer");
    return { leadId: ids.leadId, clientId: lead.client_id, name: lead.name, company: lead.company, email: lead.email };
  }
  const row = await queryOne<{ name: string; company: string | null; email: string | null }>(
    `select c.name, c.company,
       coalesce(c.email, (select k.email from ${CLIENT_CONTACTS_TABLE} k where k.client_id = c.id and k.email is not null
                          order by k.is_primary desc limit 1)) as email
     from ${CLIENTS_TABLE} c where c.id = $1`,
    [ids.clientId],
    client,
  );
  if (!row) throw new ConflictError("That client no longer exists.", "customer");
  return { leadId: null, clientId: ids.clientId, ...row };
}

export async function createProposal(actor: AdminActor, input: ProposalInput): Promise<string> {
  assertCan(actor, "proposals:create");
  return transaction(async (client) => {
    const customer = await resolveCustomer(client, input.customer);
    const projectId = await projectOfClient(client, input.projectId, customer.clientId);
    const totals = priceLines(input.items, input.discount, input.taxRate);
    const row = await queryOne<{ id: string; number: string }>(
      `insert into ${PROPOSALS_TABLE}
         (title, lead_id, client_id, customer_name, customer_company, customer_email, items, subtotal, discount, tax_rate, tax, total,
          valid_until, notes, terms, public_token, created_by, project_id)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18) returning id, number`,
      [
        input.title,
        customer.leadId,
        customer.clientId,
        customer.name,
        customer.company,
        customer.email,
        JSON.stringify(input.items),
        totals.subtotal,
        totals.discount,
        totals.taxRate,
        totals.tax,
        totals.total,
        input.validUntil,
        input.notes,
        input.terms,
        newPublicToken(),
        actor.userId,
        projectId,
      ],
      client,
    );
    if (!row) throw new Error("Insert returned no row");
    await logActivity(client, actor, { action: "create", entityType: ENTITY, entityId: row.id, projectId, summary: `Drafted proposal ${row.number} for ${customer.name}` });
    if (customer.leadId) {
      await logActivity(client, actor, { action: "update", entityType: "lead", entityId: customer.leadId, summary: `Drafted proposal ${row.number}` });
    }
    return row.id;
  });
}

async function lockProposal(client: Queryable, id: string) {
  const row = await queryOne<{ number: string; status: Proposal["status"]; expired: boolean; lead_id: string | null }>(
    `select number, status, valid_until < current_date as expired, lead_id from ${PROPOSALS_TABLE} where id = $1 for update`,
    [id],
    client,
  );
  if (!row) throw new NotFoundError();
  return row;
}

/** Changes a proposal that hasn't been answered yet. A sent one changes for the customer too. */
export async function updateProposal(actor: AdminActor, id: string, input: ProposalInput): Promise<void> {
  assertCan(actor, "proposals:edit");
  await transaction(async (client) => {
    const before = await lockProposal(client, id);
    if (before.status === "accepted" || before.status === "rejected") {
      throw new ConflictError("This proposal has been answered, so it can’t change. Duplicate it to send a new version.");
    }
    const customer = await resolveCustomer(client, input.customer);
    const projectId = await projectOfClient(client, input.projectId, customer.clientId);
    const totals = priceLines(input.items, input.discount, input.taxRate);
    await query(
      `update ${PROPOSALS_TABLE} set title = $2, lead_id = $3, client_id = $4, customer_name = $5, customer_company = $6, customer_email = $7,
         items = $8, subtotal = $9, discount = $10, tax_rate = $11, tax = $12, total = $13, valid_until = $14, notes = $15, terms = $16,
         project_id = $17
       where id = $1`,
      [
        id,
        input.title,
        customer.leadId,
        customer.clientId,
        customer.name,
        customer.company,
        customer.email,
        JSON.stringify(input.items),
        totals.subtotal,
        totals.discount,
        totals.taxRate,
        totals.tax,
        totals.total,
        input.validUntil,
        input.notes,
        input.terms,
        projectId,
      ],
      client,
    );
    await logActivity(client, actor, { action: "update", entityType: ENTITY, entityId: id, projectId, summary: `Edited proposal ${before.number}` });
  });
}

/** A new draft with the same customer and lines, open for another full period. Returns its id. */
export async function duplicateProposal(actor: AdminActor, id: string): Promise<string> {
  assertCan(actor, "proposals:create");
  return transaction(async (client) => {
    const row = await queryOne<{ id: string; number: string; source: string }>(
      `insert into ${PROPOSALS_TABLE}
         (title, lead_id, client_id, customer_name, customer_company, customer_email, items, subtotal, discount, tax_rate, tax, total,
          valid_until, notes, terms, public_token, created_by, project_id)
       select title, lead_id, client_id, customer_name, customer_company, customer_email, items, subtotal, discount, tax_rate, tax, total,
          $2::date, notes, terms, $3, $4, project_id
       from ${PROPOSALS_TABLE} where id = $1
       returning id, number, (select number from ${PROPOSALS_TABLE} where id = $1) as source`,
      [id, isoDateIn(PROPOSAL_VALID_DAYS), newPublicToken(), actor.userId],
      client,
    );
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, { action: "duplicate", entityType: ENTITY, entityId: row.id, summary: `Copied proposal ${row.source} to ${row.number}` });
    return row.id;
  });
}

export async function deleteProposal(actor: AdminActor, id: string): Promise<void> {
  assertCan(actor, "proposals:delete");
  await transaction(async (client) => {
    const row = await queryOne<{ number: string }>(`delete from ${PROPOSALS_TABLE} where id = $1 returning number`, [id], client);
    if (!row) throw new NotFoundError();
    await logActivity(client, actor, { action: "delete", entityType: ENTITY, entityId: id, summary: `Deleted proposal ${row.number}` });
  });
}

/**
 * Sends (or sends again) a proposal: emails the link when email is set up, and moves its lead to
 * Proposal sent. Without email it is marked sent and the link comes back to pass on by hand.
 */
export async function sendProposal(actor: AdminActor, id: string): Promise<SendResult> {
  assertCan(actor, "proposals:edit");
  const [proposal, sender] = await Promise.all([getProposal(actor, id), getBillingSender()]);
  if (!proposal) throw new NotFoundError();
  if (proposal.status === "accepted" || proposal.status === "rejected") throw new ConflictError("This proposal has already been answered.");
  if (proposal.state === "expired") throw new ConflictError("Its valid-until date has passed. Edit the date, then send it again.");

  const link = proposalLink(proposal.publicToken);
  const to = proposal.customer.email;
  const emailed =
    to && canSendEmail()
      ? await sendLoggedEmail(actor, "proposal", proposalEmail(to, proposal, sender, link), {
          proposalId: id,
          leadId: proposal.leadId,
          clientId: proposal.clientId,
          projectId: proposal.projectId,
        })
      : false;

  await transaction(async (client) => {
    const before = await lockProposal(client, id);
    await query(
      `update ${PROPOSALS_TABLE} set status = case when status = 'draft' then 'sent' else status end, sent_at = now() where id = $1`,
      [id],
      client,
    );
    const how = emailed ? `emailed it to ${to}` : "marked it as sent";
    await logActivity(client, actor, { action: "send", entityType: ENTITY, entityId: id, projectId: proposal.projectId, summary: `Sent proposal ${before.number}: ${how}` });
    if (before.lead_id) {
      const moved = await queryOne<{ name: string }>(
        `update ${LEADS_TABLE} set stage = 'proposal_sent', stage_changed_at = now()
         where id = $1 and stage in ('new', 'contacted') returning name`,
        [before.lead_id],
        client,
      );
      if (moved) {
        await logActivity(client, actor, {
          action: "status",
          entityType: "lead",
          entityId: before.lead_id,
          summary: `Moved ${moved.name} to ${leadStages.proposal_sent.label} with ${before.number}`,
        });
      }
    }
    // The client's portal logins see it too: addressed to the client, or to a lead that became one.
    const owner = await queryOne<{ client_id: string | null }>(
      `select coalesce(p.client_id, l.client_id) as client_id from ${PROPOSALS_TABLE} p left join ${LEADS_TABLE} l on l.id = p.lead_id where p.id = $1`,
      [id],
      client,
    );
    if (owner?.client_id) {
      await notifyClient(client, owner.client_id, {
        type: "proposal",
        title: `Proposal ${before.number} is ready for you`,
        message: `${proposal.title} · ${formatPounds(proposal.totals.total)}`,
        link: `/portal/proposals/${id}`,
      });
    }
  });
  return { link, emailed, to };
}

// --- The customer's side: the public link --------------------------------------

/** A sent proposal by its link. Drafts aren't shown. */
export async function getPublicProposal(token: string): Promise<Proposal | null> {
  const row = await queryOne<ProposalRow>(`${selectProposal} where p.public_token = $1 and p.status <> 'draft'`, [token]);
  return row ? toProposal(row) : null;
}

const customerActor = (proposal: { customer_name: string; customer_email: string | null }) => ({
  userId: null,
  email: proposal.customer_email ?? proposal.customer_name,
  type: "client" as const,
});

const adminProposalLink = (id: string) => new URL(`/admin/proposals/${id}`, siteUrl).toString();

/** The first time the customer opens it: marks it viewed and tells the team, in the dashboard and by email. */
export async function recordProposalView(token: string): Promise<void> {
  const opened = await transaction(async (client) => {
    const row = await queryOne<{ id: string; number: string; customer_name: string; customer_email: string | null }>(
      `update ${PROPOSALS_TABLE} set status = 'viewed', viewed_at = now()
       where public_token = $1 and status = 'sent' returning id, number, customer_name, customer_email`,
      [token],
      client,
    );
    if (!row) return null;
    await logActivity(client, customerActor(row), { action: "status", entityType: ENTITY, entityId: row.id, summary: `${row.customer_name} opened proposal ${row.number}` });
    await notify(
      client,
      { permission: "proposals:edit" },
      { type: "proposal", title: `${row.customer_name} opened ${row.number}`, message: "A good moment to follow up.", link: `/admin/proposals/${row.id}` },
    );
    return row;
  });
  if (!opened) return;
  await sendTeamAlert(
    "team_alert",
    {
      subject: `👀 ${opened.customer_name} opened proposal ${opened.number}`,
      heading: `${opened.customer_name} opened ${opened.number}`,
      preheader: "A good moment to follow up.",
      facts: [
        ["Proposal", opened.number],
        ["Customer", opened.customer_name],
        ...(opened.customer_email ? [["Email", opened.customer_email] as [string, string]] : []),
      ],
      message: "A good moment to follow up.",
      link: adminProposalLink(opened.id),
      linkLabel: "Open the proposal",
      replyTo: opened.customer_email,
    },
    { proposalId: opened.id },
  );
}

/** What answering needs from a proposal, read with the row locked. Needs the table aliased `p`. */
const selectAnswerable = `select p.id, p.number, p.status, p.valid_until < current_date as expired, p.lead_id, p.project_id, p.total, p.customer_name, p.customer_email
  from ${PROPOSALS_TABLE} p`;

/** The customer accepts or declines from the link. Accepting marks the lead as won. */
export async function respondToProposal(token: string, decision: "accept" | "reject", note: string | null): Promise<void> {
  const answered = await transaction(async (client) => {
    const row = await queryOne<AnswerableProposalRow>(`${selectAnswerable} where p.public_token = $1 for update`, [token], client);
    return answerProposal(client, row, decision, note, row ? customerActor(row) : null);
  });
  await sendTeamAlert("team_alert", answered.alert, { proposalId: answered.id, projectId: answered.projectId ?? undefined });
}

/**
 * A signed-in client answers from the portal: only a proposal addressed to their client, or to the lead that
 * became it. Anyone else's reads as not found.
 */
export async function respondToClientProposal(actor: PortalActor, id: string, decision: "accept" | "reject", note: string | null): Promise<void> {
  assertPortalCan(actor, "finance");
  assertPortalCan(actor, "approvals");
  const answered = await transaction(async (client) => {
    const row = await queryOne<AnswerableProposalRow>(
      `${selectAnswerable} where p.id = $1 and (p.client_id = $2 or p.lead_id in (select id from ${LEADS_TABLE} where client_id = $2)) for update of p`,
      [id, actor.clientId],
      client,
    );
    return answerProposal(client, row, decision, note, toClientActivityActor(actor));
  });
  await sendTeamAlert("team_alert", answered.alert, { proposalId: answered.id, projectId: answered.projectId ?? undefined, clientId: actor.clientId });
}

/** Records an answer on a locked proposal, logs it as the customer and tells the team. Returns the email for the team inbox, sent after commit. */
async function answerProposal(
  client: Queryable,
  row: AnswerableProposalRow | null,
  decision: "accept" | "reject",
  note: string | null,
  by: ActivityActor | null,
): Promise<{ id: string; projectId: string | null; alert: TeamAlert }> {
  if (!row || !by || row.status === "draft") throw new NotFoundError();
  if (row.status === "accepted" || row.status === "rejected") throw new ConflictError("This proposal has already been answered.");
  if (row.expired) throw new ConflictError("This proposal has expired. Please ask us for an updated one.");

  const status = decision === "accept" ? "accepted" : "rejected";
  await query(
    `update ${PROPOSALS_TABLE} set status = $2, responded_at = now(), response_note = $3,
       viewed_at = coalesce(viewed_at, now()) where id = $1`,
    [row.id, status, note],
    client,
  );
  const verb = decision === "accept" ? "accepted" : "declined";
  await logActivity(client, by, {
    action: "respond",
    entityType: ENTITY,
    entityId: row.id,
    projectId: row.project_id,
    summary: `${row.customer_name} ${verb} proposal ${row.number}`,
  });

  if (decision === "accept" && row.lead_id) {
    const won = await queryOne<{ name: string }>(
      `update ${LEADS_TABLE} set stage = 'won', stage_changed_at = now() where id = $1 and stage not in ('won', 'lost') returning name`,
      [row.lead_id],
      client,
    );
    if (won) {
      await logActivity(client, by, {
        action: "status",
        entityType: "lead",
        entityId: row.lead_id,
        summary: `${won.name} moved to ${leadStages.won.label}: proposal ${row.number} accepted`,
      });
    }
  }
  await notify(
    client,
    { permission: "proposals:edit" },
    {
      type: "proposal",
      title: `${row.customer_name} ${verb} ${row.number}`,
      message: decision === "accept" ? `${formatPounds(Number(row.total))}. Create the invoice when the work is booked.` : (note ?? ""),
      link: `/admin/proposals/${row.id}`,
    },
  );
  const total = formatPounds(Number(row.total));
  return {
    id: row.id,
    projectId: row.project_id,
    alert: {
      subject: `${decision === "accept" ? "✅" : "✖️"} ${row.customer_name} ${verb} proposal ${row.number}`,
      heading: `Proposal ${row.number} ${verb}`,
      preheader: decision === "accept" ? `${total}. Create the invoice when the work is booked.` : `${row.customer_name} declined it.`,
      facts: [
        ["Proposal", row.number],
        ["Customer", row.customer_name],
        ["Total", total],
        ["Answer", decision === "accept" ? "Accepted" : "Declined"],
      ],
      message: note,
      link: adminProposalLink(row.id),
      linkLabel: "Open the proposal",
      replyTo: row.customer_email,
    },
  };
}

// --- The client's side: the portal ---------------------------------------------

/** Proposals for the client: addressed to them or to the lead that became them. Drafts never show. `$1` is the client id. */
const clientProposals = `p.status <> 'draft' and (p.client_id = $1 or p.lead_id in (select id from ${LEADS_TABLE} where client_id = $1))`;

/** The client's proposals, open ones first, keeping only what is printed on them. */
export async function listClientProposals(actor: PortalActor): Promise<ClientProposalSummary[]> {
  assertPortalCan(actor, "finance");
  const rows = await query<ProposalRow>(
    `${selectProposal} where ${clientProposals}
     order by (${PROPOSAL_STATE_SQL} in ('sent', 'viewed')) desc, coalesce(p.sent_at, p.created_at) desc`,
    [actor.clientId],
  );
  return rows.map((row) => toClientProposalSummary(toProposal(row)));
}

/** One of the client's proposals, or null when it isn't theirs. */
export async function getClientProposal(actor: PortalActor, id: string): Promise<ClientProposal | null> {
  assertPortalCan(actor, "finance");
  const row = await queryOne<ProposalRow>(`${selectProposal} where ${clientProposals} and p.id = $2`, [actor.clientId, id]);
  return row ? toClientProposal(toProposal(row)) : null;
}
