import type { EmailLog, EmailLogRow } from "@/types/models/email";

export const EMAIL_LOG_TABLE = "email_log";

export const toEmailLog = (row: EmailLogRow): EmailLog => ({
  id: row.id,
  kind: row.kind,
  to: row.to_email,
  subject: row.subject,
  body: row.body,
  status: row.status,
  resendId: row.resend_id,
  error: row.error,
  attempts: row.attempts,
  lastAttemptAt: row.last_attempt_at,
  createdAt: row.created_at,
  sentByName: row.sent_by_name,
});
