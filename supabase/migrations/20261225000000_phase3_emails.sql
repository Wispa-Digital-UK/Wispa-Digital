-- Simplified Agency OS, phase 3: message, team request and meeting emails. Safe to re-run. Read by the server only.

-- ---------------------------------------------------------------------------
-- New email kinds: a message in a project conversation (to the client), the answer to a team member request
-- (to whoever asked) and a meeting reminder. Alerts to the team inbox keep using 'team_alert'.
-- ---------------------------------------------------------------------------
alter table email_log drop constraint if exists email_log_kind_check;
alter table email_log add constraint email_log_kind_check
  check (kind in ('reply', 'proposal', 'invoice', 'reminder', 'auto_reply', 'enquiry_alert', 'digest', 'meeting', 'deliverable', 'team_alert',
                  'message', 'team_request', 'meeting_reminder'));

-- ---------------------------------------------------------------------------
-- Message emails are spaced out: a conversation emails each side at most once in a while, however many messages
-- follow, so a quick back-and-forth doesn't fill an inbox. These hold when each side was last emailed.
-- ---------------------------------------------------------------------------
alter table message_threads add column if not exists client_emailed_at timestamptz;
alter table message_threads add column if not exists team_emailed_at timestamptz;

-- ---------------------------------------------------------------------------
-- Meetings the team adds by hand get a reminder email before they start (Cal.com reminds for its own bookings).
-- The reminder job claims a meeting by setting this, so two runs never both send.
-- ---------------------------------------------------------------------------
alter table meetings add column if not exists reminder_sent_at timestamptz;
create index if not exists meetings_reminder_idx on meetings (starts_at) where status = 'scheduled' and reminder_sent_at is null and cal_booking_uid is null;
