export const EMAIL_KINDS = ["reply", "proposal", "invoice", "reminder", "auto_reply", "enquiry_alert"] as const;

/** What an email was: a written reply, a proposal, invoice or payment reminder, or the automatic answer to an enquiry. */
export type EmailKind = (typeof EMAIL_KINDS)[number];

export type EmailStatus = "sent" | "failed";

/** The records an email can belong to. A proposal for a lead is logged against both. */
export interface EmailLinks {
  enquiryId?: string | null;
  leadId?: string | null;
  clientId?: string | null;
  proposalId?: string | null;
  invoiceId?: string | null;
}

export interface EmailLogRow {
  id: string;
  kind: EmailKind;
  to_email: string;
  subject: string;
  body: string;
  status: EmailStatus;
  resend_id: string | null;
  error: string | null;
  created_at: Date;
  sent_by_name: string | null;
}

export interface EmailLog {
  id: string;
  kind: EmailKind;
  to: string;
  subject: string;
  body: string;
  status: EmailStatus;
  resendId: string | null;
  error: string | null;
  createdAt: Date;
  sentByName: string | null;
}
