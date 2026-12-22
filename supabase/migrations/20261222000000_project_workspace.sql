-- Agency OS, phase 2: the project workspace. Every project belongs to a client, and the team runs it from one
-- page: tasks, milestones, money, meetings, messages, emails, files, contacts and its history.
-- Safe to re-run. Everything here is read by the server only.

-- ---------------------------------------------------------------------------
-- Tasks: the team's work on a project. Never shown in the portal.
-- position orders cards inside a status column (fractional, so a move rewrites one row).
-- ---------------------------------------------------------------------------
create table if not exists tasks (
  id           uuid primary key default gen_random_uuid(),
  project_id   uuid not null references projects (id) on delete cascade,
  milestone_id uuid references project_milestones (id) on delete set null,
  title        text not null check (length(title) between 1 and 200),
  description  text,
  status       text not null default 'todo' check (status in ('backlog', 'todo', 'in_progress', 'review', 'done')),
  priority     text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  assignee_id  uuid references users (id) on delete set null,
  due_date     date,
  labels       text[] not null default '{}',
  checklist    jsonb not null default '[]',
  position     double precision not null default 0,
  completed_at timestamptz,
  created_by   uuid references users (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists tasks_project_idx on tasks (project_id, status, position);
create index if not exists tasks_assignee_idx on tasks (assignee_id, status) where assignee_id is not null;
create index if not exists tasks_open_due_idx on tasks (due_date) where status <> 'done';

-- ---------------------------------------------------------------------------
-- Meetings on a project. Added by hand for now; Cal.com bookings fill cal_booking_uid later.
-- ---------------------------------------------------------------------------
create table if not exists meetings (
  id              uuid primary key default gen_random_uuid(),
  project_id      uuid not null references projects (id) on delete cascade,
  client_id       uuid not null references clients (id) on delete cascade,
  cal_booking_uid text unique,
  title           text not null check (length(title) between 1 and 160),
  starts_at       timestamptz not null,
  ends_at         timestamptz not null,
  meeting_url     text,
  status          text not null default 'scheduled' check (status in ('scheduled', 'completed', 'cancelled')),
  notes           text,
  client_booked   boolean not null default false,
  created_by      uuid references users (id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index if not exists meetings_project_idx on meetings (project_id, starts_at);
create index if not exists meetings_client_idx on meetings (client_id, starts_at);

-- ---------------------------------------------------------------------------
-- The client's people on a project, picked from the client's contacts. One may be the main contact:
-- the progress digest and "Email client" go to them.
-- ---------------------------------------------------------------------------
create table if not exists project_contacts (
  project_id uuid not null references projects (id) on delete cascade,
  contact_id uuid not null references client_contacts (id) on delete cascade,
  is_main    boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (project_id, contact_id)
);
create unique index if not exists project_contacts_main_idx on project_contacts (project_id) where is_main;
create index if not exists project_contacts_contact_idx on project_contacts (contact_id);

-- ---------------------------------------------------------------------------
-- What each portal login may do. finance: invoices and proposals; approvals: answer deliverables and
-- proposals; messages: read and write messages; milestones: see a project's milestones.
-- ---------------------------------------------------------------------------
alter table portal_users add column if not exists permissions text[] not null default array['finance', 'approvals', 'messages', 'milestones'];
alter table portal_users drop constraint if exists portal_users_permissions_check;
alter table portal_users add constraint portal_users_permissions_check
  check (permissions <@ array['finance', 'approvals', 'messages', 'milestones']::text[]);

-- ---------------------------------------------------------------------------
-- Project links, so the workspace can show a project's money, emails and history.
-- The activity log keeps its entries after a project is deleted, so its link has no foreign key.
-- ---------------------------------------------------------------------------
alter table invoices add column if not exists project_id uuid references projects (id) on delete set null;
create index if not exists invoices_project_idx on invoices (project_id) where project_id is not null;

alter table proposals add column if not exists project_id uuid references projects (id) on delete set null;
create index if not exists proposals_project_idx on proposals (project_id) where project_id is not null;

alter table email_log add column if not exists project_id uuid references projects (id) on delete set null;
create index if not exists email_log_project_idx on email_log (project_id, created_at desc) where project_id is not null;
alter table email_log drop constraint if exists email_log_kind_check;
alter table email_log add constraint email_log_kind_check
  check (kind in ('reply', 'proposal', 'invoice', 'reminder', 'auto_reply', 'enquiry_alert', 'digest'));

alter table activity_log add column if not exists project_id uuid;
create index if not exists activity_log_project_idx on activity_log (project_id, created_at desc) where project_id is not null;

-- ---------------------------------------------------------------------------
-- Deliverables: a version number that goes up each time a new file replaces the last.
-- ---------------------------------------------------------------------------
alter table deliverables add column if not exists version int not null default 1;
alter table deliverables drop constraint if exists deliverables_version_check;
alter table deliverables add constraint deliverables_version_check check (version >= 1);

do $$
declare
  t text;
begin
  foreach t in array array['tasks', 'meetings'] loop
    execute format('drop trigger if exists %I_updated_at on %I', t, t);
    execute format('create trigger %I_updated_at before update on %I for each row execute function set_updated_at()', t, t);
  end loop;
  foreach t in array array['tasks', 'meetings', 'project_contacts'] loop
    execute format('alter table %I enable row level security', t);
  end loop;
end;
$$;
