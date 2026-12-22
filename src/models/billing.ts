import { balanceOf } from "@/lib/billing";
import type { Invoice, InvoiceRow, Payment, PaymentRow, Proposal, ProposalRow } from "@/types/models/billing";

export const PROPOSALS_TABLE = "proposals";
export const INVOICES_TABLE = "invoices";
export const PAYMENTS_TABLE = "payments";

/** A sent or viewed proposal past its valid-until date reads as expired. Needs the table aliased `p`. */
export const PROPOSAL_STATE_SQL = `case when p.status in ('sent', 'viewed') and p.valid_until < current_date then 'expired' else p.status end`;

/** A sent invoice past its due date reads as overdue. Needs the table aliased `i`. */
export const INVOICE_STATE_SQL = `case when i.status = 'sent' and i.due_date < current_date then 'overdue' else i.status end`;

const totalsOf = (row: ProposalRow | InvoiceRow) => ({
  subtotal: Number(row.subtotal),
  discount: Number(row.discount),
  taxRate: Number(row.tax_rate),
  tax: Number(row.tax),
  total: Number(row.total),
});

const customerOf = (row: ProposalRow | InvoiceRow) => ({ name: row.customer_name, company: row.customer_company, email: row.customer_email });

export const toProposal = (row: ProposalRow): Proposal => ({
  id: row.id,
  number: row.number,
  title: row.title,
  leadId: row.lead_id,
  clientId: row.client_id,
  projectId: row.project_id ?? null,
  customer: customerOf(row),
  status: row.status,
  state: row.state,
  items: row.items,
  totals: totalsOf(row),
  validUntil: row.valid_until,
  notes: row.notes,
  terms: row.terms,
  publicToken: row.public_token,
  sentAt: row.sent_at,
  viewedAt: row.viewed_at,
  respondedAt: row.responded_at,
  responseNote: row.response_note,
  invoiceId: row.invoice_id ?? null,
  createdByName: row.created_by_name ?? null,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export const toInvoice = (row: InvoiceRow): Invoice => {
  const totals = totalsOf(row);
  const amountPaid = Number(row.amount_paid);
  return {
    id: row.id,
    number: row.number,
    clientId: row.client_id,
    projectId: row.project_id ?? null,
    proposalId: row.proposal_id,
    proposalNumber: row.proposal_number ?? null,
    customer: customerOf(row),
    status: row.status,
    state: row.state,
    issueDate: row.issue_date,
    dueDate: row.due_date,
    items: row.items,
    totals,
    amountPaid,
    balance: balanceOf(row.status, totals.total, amountPaid),
    notes: row.notes,
    publicToken: row.public_token,
    sentAt: row.sent_at,
    paidAt: row.paid_at,
    lastReminderAt: row.last_reminder_at,
    createdByName: row.created_by_name ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

export const toPayment = (row: PaymentRow): Payment => ({
  id: row.id,
  invoiceId: row.invoice_id,
  amount: Number(row.amount),
  method: row.method,
  paidOn: row.paid_on,
  reference: row.reference,
  createdByName: row.created_by_name ?? null,
  createdAt: row.created_at,
});
