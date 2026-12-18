-- Client portal, phase A: client logins, who did what (staff or client), and the projects and
-- deliverables a client follows from /portal.

-- ---------------------------------------------------------------------------
-- Portal users: a login (users row) tied to exactly one client. Staff are the users with an
-- admins row; a user is never both (the app checks this on every portal request).
-- ---------------------------------------------------------------------------
create table if not exists portal_users (
  user_id       uuid primary key references users (id) on delete cascade,
  client_id     uuid not null references clients (id) on delete cascade,
  status        text not null default 'active' check (status in ('active', 'suspended')),
  created_by    uuid references users (id) on delete set null,
  last_login_at timestamptz,
  created_at    timestamptz not null default now()
);
create index if not exists portal_users_client_idx on portal_users (client_id);

-- ---------------------------------------------------------------------------
-- Activity log: staff changes and client actions (portal sign-ins, proposal answers).
-- ---------------------------------------------------------------------------
alter table activity_log add column if not exists actor_type text not null default 'staff';
alter table activity_log drop constraint if exists activity_log_actor_type_check;
alter table activity_log add constraint activity_log_actor_type_check check (actor_type in ('staff', 'client'));
create index if not exists activity_log_actor_type_idx on activity_log (actor_type, created_at desc);

-- ---------------------------------------------------------------------------
-- Projects and deliverables. budget and internal_notes are for the team only and never
-- leave the server on a portal request. client_visible hides a row from the portal.
-- ---------------------------------------------------------------------------
create table if not exists projects (
  id             uuid primary key default gen_random_uuid(),
  client_id      uuid not null references clients (id) on delete cascade,
  name           text not null check (length(name) between 1 and 160),
  summary        text,
  status         text not null default 'planning' check (status in ('planning', 'active', 'on_hold', 'completed', 'cancelled')),
  progress       int not null default 0 check (progress between 0 and 100),
  start_date     date,
  due_date       date,
  budget         numeric(12, 2),
  internal_notes text,
  client_visible boolean not null default true,
  created_by     uuid references users (id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  check (due_date is null or start_date is null or due_date >= start_date)
);
create index if not exists projects_client_idx on projects (client_id, status, due_date);

create table if not exists deliverables (
  id             uuid primary key default gen_random_uuid(),
  project_id     uuid not null references projects (id) on delete cascade,
  title          text not null check (length(title) between 1 and 160),
  description    text,
  status         text not null default 'in_progress'
                 check (status in ('in_progress', 'awaiting_approval', 'changes_requested', 'approved')),
  due_date       date,
  submitted_at   timestamptz,
  approved_at    timestamptz,
  internal_notes text,
  client_visible boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists deliverables_project_idx on deliverables (project_id, status, due_date);

do $$
declare
  t text;
begin
  foreach t in array array['projects', 'deliverables'] loop
    execute format('drop trigger if exists %I_updated_at on %I', t, t);
    execute format('create trigger %I_updated_at before update on %I for each row execute function set_updated_at()', t, t);
  end loop;
  -- Like every other table: only the server (service role / direct connection) reads these.
  foreach t in array array['portal_users', 'projects', 'deliverables'] loop
    execute format('alter table %I enable row level security', t);
  end loop;
end;
$$;
