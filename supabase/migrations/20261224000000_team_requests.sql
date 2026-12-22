-- Simplified Agency OS, phase 2: client team member requests, and portal permissions for meetings and documents.
-- Safe to re-run. Everything here is read by the server only.

-- ---------------------------------------------------------------------------
-- Portal permissions: meetings and documents join approvals, messages and milestones. finance stays allowed so
-- older rows keep validating, but the app no longer grants it. Every existing login keeps what it could see:
-- meetings and documents were always visible before, so they are added to everyone.
-- ---------------------------------------------------------------------------
alter table portal_users drop constraint if exists portal_users_permissions_check;
alter table portal_users add constraint portal_users_permissions_check
  check (permissions <@ array['finance', 'approvals', 'messages', 'milestones', 'meetings', 'documents']::text[]);
alter table portal_users alter column permissions set default array['approvals', 'messages', 'milestones', 'meetings', 'documents'];

update portal_users
set permissions = array(select distinct unnest(permissions || array['meetings', 'documents']))
where not (permissions @> array['meetings', 'documents']);

-- ---------------------------------------------------------------------------
-- A client's request to add someone to their portal. The team approves (which creates the login and sends a
-- set-password link) or rejects it with a reason. Requested permissions are only a suggestion: staff choose
-- the final ones when approving. One open request per email address.
-- ---------------------------------------------------------------------------
create table if not exists team_member_requests (
  id           uuid primary key default gen_random_uuid(),
  client_id    uuid not null references clients (id) on delete cascade,
  requested_by uuid references users (id) on delete set null,
  name         text not null check (length(name) between 1 and 80),
  email        text not null check (length(email) between 3 and 200),
  job_title    text check (length(job_title) <= 80),
  relationship text not null default 'team_member' check (relationship in ('team_member', 'partner', 'stakeholder')),
  permissions  text[] not null default '{}'
    check (permissions <@ array['approvals', 'messages', 'milestones', 'meetings', 'documents']::text[]),
  status       text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reason       text check (length(reason) <= 500),
  decided_by   uuid references users (id) on delete set null,
  decided_at   timestamptz,
  user_id      uuid references users (id) on delete set null,
  created_at   timestamptz not null default now()
);
create index if not exists team_member_requests_client_idx on team_member_requests (client_id, created_at desc);
create index if not exists team_member_requests_pending_idx on team_member_requests (created_at) where status = 'pending';
create unique index if not exists team_member_requests_open_email_idx on team_member_requests (lower(email)) where status = 'pending';

alter table team_member_requests enable row level security;
