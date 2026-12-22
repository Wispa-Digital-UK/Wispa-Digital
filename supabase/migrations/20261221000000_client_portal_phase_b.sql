-- Client portal, phase B: deliverable files and answers, project milestones and team, shared documents,
-- message threads with attachments, and a phone and job title on portal logins.
-- Everything here is read by the server only; portal queries pick client-safe columns and scope by client.

-- ---------------------------------------------------------------------------
-- Deliverables: the file handed over and the client's answer. New ones start hidden from the client
-- until the team shares them; the rows already there keep the value they have.
-- ---------------------------------------------------------------------------
alter table deliverables add column if not exists file_path text;
alter table deliverables add column if not exists file_name text;
alter table deliverables add column if not exists file_size bigint;
alter table deliverables add column if not exists client_note text;
alter table deliverables add column if not exists responded_at timestamptz;
alter table deliverables alter column client_visible set default false;

-- ---------------------------------------------------------------------------
-- Milestones: the steps of a project the client can follow.
-- ---------------------------------------------------------------------------
create table if not exists project_milestones (
  id             uuid primary key default gen_random_uuid(),
  project_id     uuid not null references projects (id) on delete cascade,
  title          text not null check (length(title) between 1 and 160),
  due_date       date,
  completed_at   timestamptz,
  position       int not null default 0,
  client_visible boolean not null default true,
  created_at     timestamptz not null default now()
);
create index if not exists project_milestones_project_idx on project_milestones (project_id, position);

-- The team on a project: the client sees each person's name and role here, nothing else about them.
create table if not exists project_members (
  project_id uuid not null references projects (id) on delete cascade,
  user_id    uuid not null references users (id) on delete cascade,
  role       text not null default 'Team member' check (length(role) between 1 and 80),
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

-- ---------------------------------------------------------------------------
-- Documents shared with a client (contracts, briefs, reports). Hidden until client_visible is set.
-- ---------------------------------------------------------------------------
create table if not exists client_documents (
  id             uuid primary key default gen_random_uuid(),
  client_id      uuid not null references clients (id) on delete cascade,
  project_id     uuid references projects (id) on delete set null,
  title          text not null check (length(title) between 1 and 160),
  category       text not null default 'other' check (category in ('contract', 'brief', 'design', 'report', 'other')),
  path           text not null unique,
  filename       text not null,
  mime_type      text not null,
  size_bytes     bigint not null check (size_bytes > 0),
  client_visible boolean not null default false,
  uploaded_by    uuid references users (id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists client_documents_client_idx on client_documents (client_id, client_visible, created_at desc);

-- ---------------------------------------------------------------------------
-- Messages: threads between a client and the team. Internal notes are staff-only and never leave the
-- server on a portal request. Reads are per person, so each login has its own unread count.
-- ---------------------------------------------------------------------------
create table if not exists message_threads (
  id              uuid primary key default gen_random_uuid(),
  client_id       uuid not null references clients (id) on delete cascade,
  project_id      uuid references projects (id) on delete set null,
  subject         text not null check (length(subject) between 1 and 160),
  created_by      uuid references users (id) on delete set null,
  last_message_at timestamptz not null default now(),
  created_at      timestamptz not null default now()
);
create index if not exists message_threads_client_idx on message_threads (client_id, last_message_at desc);

create table if not exists messages (
  id          uuid primary key default gen_random_uuid(),
  thread_id   uuid not null references message_threads (id) on delete cascade,
  author_id   uuid references users (id) on delete set null,
  author_type text not null check (author_type in ('client', 'staff')),
  body        text not null check (length(body) between 1 and 5000),
  internal    boolean not null default false,
  created_at  timestamptz not null default now(),
  check (not internal or author_type = 'staff')
);
create index if not exists messages_thread_idx on messages (thread_id, created_at);

create table if not exists message_attachments (
  id         uuid primary key default gen_random_uuid(),
  message_id uuid not null references messages (id) on delete cascade,
  path       text not null unique,
  filename   text not null,
  mime_type  text not null,
  size_bytes bigint not null check (size_bytes > 0),
  created_at timestamptz not null default now()
);
create index if not exists message_attachments_message_idx on message_attachments (message_id);

create table if not exists message_reads (
  thread_id uuid not null references message_threads (id) on delete cascade,
  user_id   uuid not null references users (id) on delete cascade,
  read_at   timestamptz not null default now(),
  primary key (thread_id, user_id)
);

-- ---------------------------------------------------------------------------
-- Portal logins: what a client may edit about themselves on Profile.
-- ---------------------------------------------------------------------------
alter table portal_users add column if not exists phone text;
alter table portal_users add column if not exists job_title text;

do $$
declare
  t text;
begin
  drop trigger if exists client_documents_updated_at on client_documents;
  create trigger client_documents_updated_at before update on client_documents for each row execute function set_updated_at();
  foreach t in array array['project_milestones', 'project_members', 'client_documents', 'message_threads', 'messages', 'message_attachments', 'message_reads'] loop
    execute format('alter table %I enable row level security', t);
  end loop;
end;
$$;
