export const EMAIL_KINDS = ["reply", "proposal", "invoice", "reminder", "auto_reply", "enquiry_alert", "digest", "meeting", "deliverable", "team_alert", "message", "team_request", "meeting_reminder", "candidate", "interview", "interview_reminder"] as const;

/**
 * What an email was: a written reply, a proposal, invoice or payment reminder, the automatic answer to an enquiry, a
 * progress digest, a deliverable ready for the client, or an alert to the team (new enquiry, meeting booked, a client's answer).
 */
export type EmailKind = (typeof EMAIL_KINDS)[number];

export type EmailStatus = "sent" | "failed";

/** The records an email can belong to. A proposal for a lead is logged against both. */
export interface EmailLinks {
  enquiryId?: string | null;
  leadId?: string | null;
  clientId?: string | null;
  proposalId?: string | null;
  invoiceId?: string | null;
  projectId?: string | null;
  applicationId?: string | null;
  interviewId?: string | null;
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
  attempts: number;
  last_attempt_at: Date | null;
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
  attempts: number;
  lastAttemptAt: Date | null;
  createdAt: Date;
  sentByName: string | null;
}

/** The Integrations page's email log filters, from the URL. */
export interface EmailLogFilters {
  status?: EmailStatus;
  kind?: EmailKind;
}

/** Emails in the last 30 days, for the Resend card. */
export interface EmailStats {
  sent: number;
  failed: number;
}
