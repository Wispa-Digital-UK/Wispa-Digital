import type { ReactNode } from "react";
import type { BillingCustomer, BillingTotals, Invoice, LineItem, Payment, Proposal } from "@/types/models/billing";
import type { ServerPage } from "@/types/admin";
import type { BillingSender, ProposalCustomers } from "@/types/services";
import type { BadgeTone } from "@/types/ui";

export interface LineItemsEditorProps {
  initialItems: LineItem[];
  initialDiscount: number;
  initialTaxRate: number;
  /** Offered as the work is typed, e.g. the published services. */
  suggestions: string[];
}

export interface BillingDate {
  label: string;
  /** yyyy-mm-dd or a Date. */
  value: string | Date;
}

export interface BillingDocumentProps {
  /** "Proposal" or "Invoice". */
  heading: string;
  number: string;
  title?: string | null;
  sender: BillingSender;
  customer: BillingCustomer;
  dates: BillingDate[];
  items: LineItem[];
  totals: BillingTotals;
  notes?: string | null;
  terms?: string | null;
  /** A rubber stamp across the corner, e.g. Paid or Declined. */
  stamp?: { label: string; tone: BadgeTone } | null;
  /** For invoices with money in: what was paid and what is left. */
  paid?: { amountPaid: number; balance: number } | null;
  className?: string;
}

export interface PrintButtonProps {
  label?: string;
  className?: string;
}

export interface CopyLinkFieldProps {
  link: string;
  label: string;
  hint?: ReactNode;
}

export interface ProposalResponseProps {
  token: string;
  /** The total, formatted, for the confirmation. */
  total: string;
}

export interface ProposalViewBeaconProps {
  token: string;
}

export interface PaymentListProps {
  payments: Payment[];
  canEdit: boolean;
}

export interface PaymentFormProps {
  invoiceId: string;
  balance: number;
}

/** Shared by the proposals and invoices tables on their pages and on a client's page. */
interface BillingTableProps {
  title: ReactNode;
  empty: ReactNode;
  filters?: ReactNode;
  footer?: ReactNode;
  serverPage?: ServerPage;
  /** Leaves out the customer column, e.g. on a client's own page. */
  hideCustomer?: boolean;
}

/** The row shortcuts a proposals table offers; it has none without them. */
export interface ProposalRowAccess {
  send: boolean;
  duplicate: boolean;
  invoice: boolean;
}

/** The row shortcuts an invoices table offers; it has none without them. */
export interface InvoiceRowAccess {
  send: boolean;
  markPaid: boolean;
}

export interface ProposalsTableProps extends BillingTableProps {
  proposals: Proposal[];
  access?: ProposalRowAccess;
}

export interface InvoicesTableProps extends BillingTableProps {
  invoices: Invoice[];
  access?: InvoiceRowAccess;
}

export interface BillingStatusCardProps {
  label: string;
  tone: BadgeTone;
  hint: string;
  children?: ReactNode;
}

export interface CustomerPickerProps {
  customers: ProposalCustomers;
  /** "lead:<id>" or "client:<id>". */
  defaultValue?: string;
}

export interface DateListProps {
  dates: { label: string; value: Date | null }[];
}

/** A page that reads its token from the address: a proposal or invoice link. */
export interface PublicDocumentProps {
  params: Promise<{ token: string }>;
}
