-- The client-friendly portal (Phases 2 to 4 of the 23 Dec 2026 brief). Approved on 23 Dec 2026. Safe to re-run.

-- Which emails each portal login wants: messages from the team, progress updates and meeting emails. All on to start.
alter table portal_users add column if not exists email_on_messages boolean not null default true;
alter table portal_users add column if not exists email_on_progress boolean not null default true;
alter table portal_users add column if not exists email_on_meetings boolean not null default true;

-- When a login finished or closed the first-visit checklist; null shows it.
alter table portal_users add column if not exists onboarded_at timestamptz;

-- Notes from a meeting the client may read. The team's own notes stay in `notes` and are never shown.
alter table meetings add column if not exists client_notes text;

-- A file the client attaches when asking for changes to a deliverable, kept in the private bucket.
alter table deliverables add column if not exists client_file_path text;
alter table deliverables add column if not exists client_file_name text;
alter table deliverables add column if not exists client_file_size integer;

-- The weekly progress email, switched on per project by the team (off to start), and when it last went.
alter table projects add column if not exists weekly_digest boolean not null default false;
alter table projects add column if not exists weekly_digest_sent_at timestamptz;

-- How the client felt about a finished milestone: 1 to 5 and an optional comment, once per login.
create table if not exists milestone_feedback (
  id uuid primary key default gen_random_uuid(),
  milestone_id uuid not null references project_milestones(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  comment text check (comment is null or length(comment) <= 1000),
  created_at timestamptz not null default now(),
  unique (milestone_id, user_id)
);

-- Only the server reads it, as every other table: nothing is open to Supabase's public API.
alter table milestone_feedback enable row level security;
