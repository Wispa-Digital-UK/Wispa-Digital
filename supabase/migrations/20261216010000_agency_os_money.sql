-- Agency OS, phase 2: client records with contacts and notes, proposals, invoices and payments.
-- Safe to re-run.

-- ---------------------------------------------------------------------------
-- Clients: more contact detail. Health is worked out from overdue invoices now, not stored.
-- ---------------------------------------------------------------------------
alter table clients
  add column if not exists website text,
  add column if not exists address text;
alter table clients drop column if exists health;

create table if not exists client_contacts (
  id         uuid primary key default gen_random_uuid(),
  client_id  uuid not null references clients (id) on delete cascade,
  name       text not null check (length(name) between 1 and 160),
  role       text,
  email      text,
  phone      text,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists client_contacts_client_idx on client_contacts (client_id, is_primary desc, created_at);

create table if not exists client_notes (
  id         uuid primary key default gen_random_uuid(),
  client_id  uuid not null references clients (id) on delete cascade,
  author_id  uuid references users (id) on delete set null,
  body       text not null check (length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index if not exists client_notes_client_idx on client_notes (client_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Proposals. The customer's name, company and email are copied in on every save, so the
-- document still reads right after its lead or client is edited or deleted.
-- Expired is not stored: a sent or viewed proposal past its valid-until date reads as expired.
-- ---------------------------------------------------------------------------
create sequence if not exists proposal_number_seq;

create table if not exists proposals (
  id               uuid primary key default gen_random_uuid(),
  number           text not null unique default ('PRO-' || lpad(nextval('proposal_number_seq')::text, 4, '0')),
  title            text not null check (length(title) between 1 and 160),
  lead_id          uuid references leads (id) on delete set null,
  client_id        uuid references clients (id) on delete set null,
  customer_name    text not null,
  customer_company text,
  customer_email   text,
  status           text not null default 'draft' check (status in ('draft', 'sent', 'viewed', 'accepted', 'rejected')),
  items            jsonb not null default '[]',
  subtotal         numeric(12, 2) not null default 0,
  discount         numeric(12, 2) not null default 0 check (discount >= 0),
  tax_rate         numeric(5, 2) not null default 0 check (tax_rate between 0 and 100),
  tax              numeric(12, 2) not null default 0,
  total            numeric(12, 2) not null default 0,
  valid_until      date not null,
  notes            text,
  terms            text,
  public_token     text not null unique,
  sent_at          timestamptz,
  viewed_at        timestamptz,
  responded_at     timestamptz,
  response_note    text,
  created_by       uuid references users (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists proposals_status_idx on proposals (status, created_at desc);
create index if not exists proposals_lead_idx on proposals (lead_id);
create index if not exists proposals_client_idx on proposals (client_id);

-- ---------------------------------------------------------------------------
-- Invoices and payments. Overdue is not stored: a sent invoice past its due date reads as overdue.
-- amount_paid is kept in step with the payments in the same transaction.
-- A client with invoices can't be deleted (mark it inactive instead).
-- ---------------------------------------------------------------------------
create sequence if not exists invoice_number_seq;

create table if not exists invoices (
  id               uuid primary key default gen_random_uuid(),
  number           text not null unique default ('INV-' || lpad(nextval('invoice_number_seq')::text, 4, '0')),
  client_id        uuid not null references clients (id) on delete restrict,
  proposal_id      uuid references proposals (id) on delete set null,
  customer_name    text not null,
  customer_company text,
  customer_email   text,
  status           text not null default 'draft' check (status in ('draft', 'sent', 'paid', 'cancelled')),
  issue_date       date not null default current_date,
  due_date         date not null,
  items            jsonb not null default '[]',
  subtotal         numeric(12, 2) not null default 0,
  discount         numeric(12, 2) not null default 0 check (discount >= 0),
  tax_rate         numeric(5, 2) not null default 0 check (tax_rate between 0 and 100),
  tax              numeric(12, 2) not null default 0,
  total            numeric(12, 2) not null default 0,
  amount_paid      numeric(12, 2) not null default 0 check (amount_paid >= 0),
  notes            text,
  public_token     text not null unique,
  sent_at          timestamptz,
  paid_at          timestamptz,
  last_reminder_at timestamptz,
  created_by       uuid references users (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (due_date >= issue_date)
);
create index if not exists invoices_status_idx on invoices (status, due_date);
create index if not exists invoices_client_idx on invoices (client_id, issue_date desc);
create index if not exists invoices_proposal_idx on invoices (proposal_id);
create index if not exists invoices_issue_idx on invoices (issue_date desc);

create table if not exists payments (
  id         uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references invoices (id) on delete cascade,
  amount     numeric(12, 2) not null check (amount > 0),
  method     text not null default 'bank_transfer'
             check (method in ('bank_transfer', 'card', 'cash', 'cheque', 'paypal', 'stripe', 'other')),
  paid_on    date not null default current_date,
  reference  text,
  created_by uuid references users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists payments_invoice_idx on payments (invoice_id, paid_on desc);
create index if not exists payments_paid_on_idx on payments (paid_on);

-- ---------------------------------------------------------------------------
-- updated_at triggers and row level security (no policies: only the server reads these)
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array['proposals', 'invoices'] loop
    execute format('drop trigger if exists %I_updated_at on %I', t, t);
    execute format('create trigger %I_updated_at before update on %I for each row execute function set_updated_at()', t, t);
  end loop;
  foreach t in array array['client_contacts', 'client_notes', 'proposals', 'invoices', 'payments'] loop
    execute format('alter table %I enable row level security', t);
  end loop;
end;
$$;
