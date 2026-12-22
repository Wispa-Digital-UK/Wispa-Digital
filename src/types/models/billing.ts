/** One priced line on a proposal or invoice. Pounds. */
export interface LineItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

/** Subtotal, discount, tax and total of a set of lines. Pounds, rounded to the penny. */
export interface BillingTotals {
  subtotal: number;
  discount: number;
  taxRate: number;
  tax: number;
  total: number;
}

export const PROPOSAL_STATUSES = ["draft", "sent", "viewed", "accepted", "rejected"] as const;

/** What is stored for a proposal. */
export type ProposalStatus = (typeof PROPOSAL_STATUSES)[number];

export const PROPOSAL_STATES = [...PROPOSAL_STATUSES, "expired"] as const;

/** What a proposal shows as: a sent or viewed one past its valid-until date has expired. */
export type ProposalState = (typeof PROPOSAL_STATES)[number];

export const INVOICE_STATUSES = ["draft", "sent", "paid", "cancelled"] as const;

/** What is stored for an invoice. */
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export const INVOICE_STATES = ["draft", "sent", "overdue", "paid", "cancelled"] as const;

/** What an invoice shows as: a sent one past its due date is overdue. */
export type InvoiceState = (typeof INVOICE_STATES)[number];

export const PAYMENT_METHODS = ["bank_transfer", "card", "cash", "cheque", "paypal", "stripe", "other"] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

/** Columns proposals and invoices share. numeric comes back from pg as a string. */
interface BillingRowBase {
  id: string;
  number: string;
  client_id: string | null;
  project_id: string | null;
  customer_name: string;
  customer_company: string | null;
  customer_email: string | null;
  items: LineItem[];
  subtotal: string;
  discount: string;
  tax_rate: string;
  tax: string;
  total: string;
  notes: string | null;
  public_token: string;
  sent_at: Date | null;
  created_by: string | null;
  created_at: Date;
  updated_at: Date;
  created_by_name?: string | null;
}

export interface ProposalRow extends BillingRowBase {
  title: string;
  lead_id: string | null;
  status: ProposalStatus;
  state: ProposalState;
  valid_until: string;
  terms: string | null;
  viewed_at: Date | null;
  responded_at: Date | null;
  response_note: string | null;
  invoice_id?: string | null;
}

/** What answering a proposal reads from it, with the row locked. */
export interface AnswerableProposalRow {
  id: string;
  number: string;
  status: ProposalStatus;
  expired: boolean;
  lead_id: string | null;
  project_id: string | null;
  total: string;
  customer_name: string;
  customer_email: string | null;
}

/** Who a proposal or invoice is for, as written on it. */
export interface BillingCustomer {
  name: string;
  company: string | null;
  email: string | null;
}

interface BillingRecord {
  id: string;
  number: string;
  clientId: string | null;
  /** The project it is for, when it was made from one. */
  projectId: string | null;
  customer: BillingCustomer;
  items: LineItem[];
  totals: BillingTotals;
  notes: string | null;
  publicToken: string;
  sentAt: Date | null;
  createdByName: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Proposal extends BillingRecord {
  title: string;
  leadId: string | null;
  status: ProposalStatus;
  state: ProposalState;
  /** yyyy-mm-dd. */
  validUntil: string;
  terms: string | null;
  viewedAt: Date | null;
  respondedAt: Date | null;
  responseNote: string | null;
  /** The invoice made from it, once there is one. */
  invoiceId: string | null;
}

export interface InvoiceRow extends BillingRowBase {
  client_id: string;
  proposal_id: string | null;
  status: InvoiceStatus;
  state: InvoiceState;
  issue_date: string;
  due_date: string;
  amount_paid: string;
  paid_at: Date | null;
  last_reminder_at: Date | null;
  proposal_number?: string | null;
}

export interface Invoice extends BillingRecord {
  clientId: string;
  proposalId: string | null;
  proposalNumber: string | null;
  status: InvoiceStatus;
  state: InvoiceState;
  /** yyyy-mm-dd. */
  issueDate: string;
  dueDate: string;
  amountPaid: number;
  /** What is still owed. Nothing once paid or cancelled. */
  balance: number;
  paidAt: Date | null;
  lastReminderAt: Date | null;
}

export interface PaymentRow {
  id: string;
  invoice_id: string;
  amount: string;
  method: PaymentMethod;
  paid_on: string;
  reference: string | null;
  created_by: string | null;
  created_at: Date;
  created_by_name?: string | null;
}

export interface Payment {
  id: string;
  invoiceId: string;
  amount: number;
  method: PaymentMethod;
  /** yyyy-mm-dd. */
  paidOn: string;
  reference: string | null;
  createdByName: string | null;
  createdAt: Date;
}
