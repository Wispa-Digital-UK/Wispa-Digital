-- Portal access from the admin: staff invite a client's people by email, and each sets their own
-- password from a one-time link. Nobody else ever knows it, and no password goes by email.
alter table portal_users drop constraint if exists portal_users_status_check;
alter table portal_users add constraint portal_users_status_check check (status in ('active', 'invited', 'suspended'));
alter table portal_users add column if not exists invited_at timestamptz;

-- Only the SHA-256 of the token is stored; the link carries the token itself.
create table if not exists portal_invites (
  user_id    uuid primary key references users (id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_by uuid references users (id) on delete set null,
  created_at timestamptz not null default now()
);

alter table portal_invites enable row level security;
