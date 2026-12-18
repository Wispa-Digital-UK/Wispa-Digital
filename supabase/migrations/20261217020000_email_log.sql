-- Every email the admin sends through Resend: replies, proposals, invoices, reminders.
-- Linked to whatever it was about, so each record can show its own email history.
create table if not exists email_log (
  id          uuid primary key default gen_random_uuid(),
  kind        text not null check (kind in ('reply', 'proposal', 'invoice', 'reminder')),
  to_email    text not null,
  subject     text not null,
  body        text not null,
  status      text not null check (status in ('sent', 'failed')),
  resend_id   text,
  error       text,
  enquiry_id  uuid references contact_enquiries (id) on delete set null,
  lead_id     uuid references leads (id) on delete set null,
  client_id   uuid references clients (id) on delete set null,
  proposal_id uuid references proposals (id) on delete set null,
  invoice_id  uuid references invoices (id) on delete set null,
  sent_by     uuid references users (id) on delete set null,
  created_at  timestamptz not null default now()
);
create index if not exists email_log_created_idx  on email_log (created_at desc);
create index if not exists email_log_enquiry_idx  on email_log (enquiry_id, created_at desc) where enquiry_id is not null;
create index if not exists email_log_lead_idx     on email_log (lead_id, created_at desc) where lead_id is not null;
create index if not exists email_log_client_idx   on email_log (client_id, created_at desc) where client_id is not null;
create index if not exists email_log_proposal_idx on email_log (proposal_id, created_at desc) where proposal_id is not null;
create index if not exists email_log_invoice_idx  on email_log (invoice_id, created_at desc) where invoice_id is not null;

alter table email_log enable row level security;
-- Like every other table: only the server (service role / direct connection) reads these.
alter table enquiry_attachments enable row level security;
