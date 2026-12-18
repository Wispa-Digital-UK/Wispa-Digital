import type { InvoiceState, PaymentMethod, ProposalState } from "@/types/models/billing";
import type { BadgeTone } from "@/types/ui";

/** UK standard VAT, filled in on new proposals and invoices. */
export const DEFAULT_TAX_RATE = 20;

/** How long a new proposal stays open, in days. */
export const PROPOSAL_VALID_DAYS = 30;

/** Payment terms on a new invoice, in days. */
export const INVOICE_DUE_DAYS = 14;

/** An invoice this many days past due makes its client critical rather than at risk. */
export const CRITICAL_OVERDUE_DAYS = 30;

/** Most lines on one proposal or invoice. */
export const MAX_LINE_ITEMS = 50;

export const defaultProposalTerms =
  "50% of the total is due before work starts and the balance on completion. Prices are in pounds sterling.";

export const defaultInvoiceNotes = "Payment by bank transfer, please. Quote the invoice number as the reference.";

export const proposalStateLabels: Record<ProposalState, string> = {
  draft: "Draft",
  sent: "Sent",
  viewed: "Viewed",
  accepted: "Accepted",
  rejected: "Declined",
  expired: "Expired",
};

export const proposalStateTones: Record<ProposalState, BadgeTone> = {
  draft: "neutral",
  sent: "accent",
  viewed: "warning",
  accepted: "success",
  rejected: "danger",
  expired: "neutral",
};

/** What each proposal state means, under the status on its page. */
export const proposalStateHints: Record<ProposalState, string> = {
  draft: "Only your team can see it. Send it when it’s ready.",
  sent: "Sent. Waiting for them to open the link.",
  viewed: "They’ve opened it. A good moment to follow up.",
  accepted: "Accepted. Turn it into an invoice when the work is booked.",
  rejected: "They declined it. Duplicate it to send a revised version.",
  expired: "The valid-until date has passed. Change it and send again, or duplicate it.",
};

export const invoiceStateLabels: Record<InvoiceState, string> = {
  draft: "Draft",
  sent: "Sent",
  overdue: "Overdue",
  paid: "Paid",
  cancelled: "Cancelled",
};

export const invoiceStateTones: Record<InvoiceState, BadgeTone> = {
  draft: "neutral",
  sent: "accent",
  overdue: "danger",
  paid: "success",
  cancelled: "neutral",
};

export const paymentMethodLabels: Record<PaymentMethod, string> = {
  bank_transfer: "Bank transfer",
  card: "Card",
  cash: "Cash",
  cheque: "Cheque",
  paypal: "PayPal",
  stripe: "Stripe",
  other: "Other",
};
