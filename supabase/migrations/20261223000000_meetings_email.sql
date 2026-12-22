-- Agency OS, phase 3: Cal.com meetings and Resend extensions. Safe to re-run. Read by the server only.

-- ---------------------------------------------------------------------------
-- Meetings booked through Cal.com: who booked, so the team and the portal can say.
-- cal_booking_uid (unique, from the project workspace migration) ties a row to its Cal.com booking.
-- ---------------------------------------------------------------------------
alter table meetings add column if not exists attendee_name text;
alter table meetings add column if not exists attendee_email text;
create index if not exists meetings_client_starts_idx on meetings (client_id, starts_at desc);

-- ---------------------------------------------------------------------------
-- Email log: keep what was sent so a failed email can be sent again from Integrations, and count the tries.
-- ---------------------------------------------------------------------------
alter table email_log add column if not exists html text;
alter table email_log add column if not exists reply_to text;
alter table email_log add column if not exists attempts int not null default 1;
alter table email_log add column if not exists last_attempt_at timestamptz;
alter table email_log drop constraint if exists email_log_attempts_check;
alter table email_log add constraint email_log_attempts_check check (attempts >= 1);
create index if not exists email_log_failed_idx on email_log (created_at desc) where status = 'failed';

alter table email_log drop constraint if exists email_log_kind_check;
alter table email_log add constraint email_log_kind_check
  check (kind in ('reply', 'proposal', 'invoice', 'reminder', 'auto_reply', 'enquiry_alert', 'digest', 'meeting', 'deliverable', 'team_alert'));
