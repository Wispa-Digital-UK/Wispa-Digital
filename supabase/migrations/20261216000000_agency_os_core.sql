-- Agency OS, phase 1: roles and a permission matrix, invites, notifications, leads, clients,
-- and enquiries that move through a pipeline. Safe to re-run.

-- ---------------------------------------------------------------------------
-- Roles: owner becomes admin (everything) and admin becomes manager. SEO is new.
-- ---------------------------------------------------------------------------
alter table admins drop constraint if exists admins_role_check;
update admins set role = case role when 'owner' then 'admin' when 'admin' then 'manager' else role end
where role in ('owner', 'admin') and not exists (select 1 from schema_migrations where name = '20261216000000_agency_os_core.sql');
alter table admins add constraint admins_role_check check (role in ('admin', 'manager', 'hr', 'editor', 'seo'));

alter table admins
  add column if not exists status        text not null default 'active',
  add column if not exists invited_at    timestamptz,
  add column if not exists last_login_at timestamptz;
alter table admins drop constraint if exists admins_status_check;
alter table admins add constraint admins_status_check check (status in ('active', 'invited', 'suspended'));
create index if not exists admins_status_idx on admins (status, role);

-- What each role may do, as "module:action" strings. A role without a row uses the defaults in
-- src/config/permissions.ts; the admin role always has everything and is never stored.
create table if not exists role_permissions (
  role        text primary key check (role in ('manager', 'hr', 'editor', 'seo')),
  permissions text[] not null default '{}',
  updated_by  uuid references users (id) on delete set null,
  updated_at  timestamptz not null default now()
);

-- One open invite per person. Only a hash of the token is stored; the link holds the token itself.
create table if not exists admin_invites (
  user_id    uuid primary key references users (id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_by uuid references users (id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Notifications: one row per person, shown under the bell.
-- ---------------------------------------------------------------------------
create table if not exists notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references users (id) on delete cascade,
  type       text not null,
  title      text not null,
  message    text not null default '',
  link       text,
  read_at    timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on notifications (user_id, created_at desc);
create index if not exists notifications_unread_idx on notifications (user_id) where read_at is null;

-- ---------------------------------------------------------------------------
-- Clients and leads
-- ---------------------------------------------------------------------------
create table if not exists clients (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (length(name) between 1 and 160),
  company    text,
  email      text,
  phone      text,
  status     text not null default 'active' check (status in ('active', 'inactive')),
  health     text not null default 'good' check (health in ('good', 'at_risk', 'critical')),
  notes      text,
  created_by uuid references users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists clients_status_idx on clients (status, created_at desc);
create index if not exists clients_email_idx on clients (lower(email));
create index if not exists clients_created_idx on clients (created_at desc);

create table if not exists leads (
  id               uuid primary key default gen_random_uuid(),
  name             text not null check (length(name) between 1 and 160),
  email            text,
  phone            text,
  company          text,
  budget           numeric(12, 2) check (budget >= 0),
  source           text not null default 'website'
                   check (source in ('website', 'enquiry', 'referral', 'linkedin', 'email', 'phone', 'event', 'other')),
  stage            text not null default 'new'
                   check (stage in ('new', 'contacted', 'proposal_sent', 'negotiation', 'won', 'lost')),
  priority         text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  assigned_to      uuid references users (id) on delete set null,
  next_follow_up   timestamptz,
  details          text,
  enquiry_id       uuid references contact_enquiries (id) on delete set null,
  client_id        uuid references clients (id) on delete set null,
  stage_changed_at timestamptz not null default now(),
  created_by       uuid references users (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists leads_stage_idx on leads (stage, updated_at desc);
create index if not exists leads_assigned_idx on leads (assigned_to, stage);
create index if not exists leads_created_idx on leads (created_at desc);
create index if not exists leads_email_idx on leads (lower(email));
create index if not exists leads_client_idx on leads (client_id);
create index if not exists leads_follow_up_idx on leads (next_follow_up) where next_follow_up is not null;
create unique index if not exists leads_enquiry_idx on leads (enquiry_id) where enquiry_id is not null;

create table if not exists lead_notes (
  id         uuid primary key default gen_random_uuid(),
  lead_id    uuid not null references leads (id) on delete cascade,
  author_id  uuid references users (id) on delete set null,
  body       text not null check (length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index if not exists lead_notes_lead_idx on lead_notes (lead_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Enquiries: a status per step, an owner, notes, and the lead they became.
-- ---------------------------------------------------------------------------
alter table contact_enquiries drop constraint if exists contact_enquiries_status_check;
update contact_enquiries set status = 'closed' where status = 'handled';
alter table contact_enquiries
  add constraint contact_enquiries_status_check check (status in ('new', 'in_progress', 'replied', 'closed', 'spam'));

do $$
begin
  if exists (select 1 from information_schema.columns where table_name = 'contact_enquiries' and column_name = 'handled_by') then
    alter table contact_enquiries rename column handled_by to status_changed_by;
    alter table contact_enquiries rename column handled_at to status_changed_at;
  end if;
end;
$$;

alter table contact_enquiries
  add column if not exists phone       text,
  add column if not exists source      text not null default 'contact_form',
  add column if not exists assigned_to uuid references users (id) on delete set null,
  add column if not exists lead_id     uuid references leads (id) on delete set null;
create index if not exists contact_enquiries_assigned_idx on contact_enquiries (assigned_to, status);
create index if not exists contact_enquiries_email_idx on contact_enquiries (lower(email));

create table if not exists enquiry_notes (
  id         uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references contact_enquiries (id) on delete cascade,
  author_id  uuid references users (id) on delete set null,
  body       text not null check (length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index if not exists enquiry_notes_enquiry_idx on enquiry_notes (enquiry_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Activity log: timelines per record and filters by person and action.
-- ---------------------------------------------------------------------------
create index if not exists activity_log_record_idx on activity_log (entity_type, entity_id, created_at desc);
create index if not exists activity_log_actor_idx on activity_log (actor_id, created_at desc);
create index if not exists activity_log_action_idx on activity_log (action, created_at desc);

-- ---------------------------------------------------------------------------
-- updated_at triggers and row level security (no policies: only the server reads these)
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array['clients', 'leads'] loop
    execute format('drop trigger if exists %I_updated_at on %I', t, t);
    execute format('create trigger %I_updated_at before update on %I for each row execute function set_updated_at()', t, t);
  end loop;
  foreach t in array array['role_permissions', 'admin_invites', 'notifications', 'clients', 'leads', 'lead_notes', 'enquiry_notes'] loop
    execute format('alter table %I enable row level security', t);
  end loop;
end;
$$;
