-- HR: the Google Drive backup of CVs and the candidate list. Safe to re-run. Read by the server only.
--
-- Adds five empty tables and two empty columns. No applicant, job, department or CV is changed. Nothing is copied to
-- Google until an admin connects an account. The code that is live now doesn't know these, so this can run before the
-- new code is deployed.

-- The Google accounts that hold copies. One is active and gets new CVs; the others stay so their CVs can be opened.
create table if not exists drive_accounts (
  id               uuid primary key default gen_random_uuid(),
  google_id        text not null unique,
  email            text not null,
  status           text not null default 'old' check (status in ('active', 'full', 'old')),
  -- The sign-in from Google, encrypted with DRIVE_TOKEN_KEY. Null: disconnected.
  token            text,
  -- As Google says, in bytes. No limit: Google gave none.
  space_limit      bigint,
  space_used       bigint,
  space_checked_at timestamptz,
  -- The last warning given about space, in percent, so each is given once.
  warned           smallint not null default 0 check (warned in (0, 80, 95)),
  connected_by     uuid references users (id) on delete set null,
  connected_at     timestamptz not null default now(),
  disconnected_at  timestamptz,
  created_at       timestamptz not null default now()
);
create unique index if not exists drive_accounts_active_idx on drive_accounts (status) where status = 'active';
alter table drive_accounts enable row level security;

-- The folders made in each account, remembered by Drive's own id. `key` says what it is for: root, exports,
-- department:<id>, job:<id> or year:<job>:<year>. `name` is the one we last gave it.
create table if not exists drive_folders (
  id         uuid primary key default gen_random_uuid(),
  account_id uuid not null references drive_accounts (id) on delete cascade,
  key        text not null,
  parent_key text,
  drive_id   text not null unique,
  name       text not null,
  ready      boolean not null default false,
  created_at timestamptz not null default now(),
  unique (account_id, key)
);
alter table drive_folders enable row level security;

-- One row for each CV's copy. It stays when the application is removed, so the copy in Drive can still be found.
create table if not exists drive_copies (
  id              uuid primary key default gen_random_uuid(),
  application_id  uuid references job_applications (id) on delete set null,
  cv_path         text not null,
  account_id      uuid not null references drive_accounts (id) on delete restrict,
  folder_key      text not null,
  -- Chosen before the upload, so trying again can never make a second file.
  drive_id        text not null unique,
  file_name       text not null,
  -- missing: it was deleted in Drive, so the CV is copied again. Kept, as it may still be in the trash.
  status          text not null default 'uploading' check (status in ('uploading', 'saved', 'missing')),
  size_bytes      bigint,
  saved_at        timestamptz,
  remove_asked_at timestamptz,
  remove_problem  text,
  created_at      timestamptz not null default now()
);
create unique index if not exists drive_copies_one_idx on drive_copies (application_id, cv_path) where status <> 'missing' and application_id is not null;
create index if not exists drive_copies_account_idx on drive_copies (account_id, folder_key);
create index if not exists drive_copies_application_idx on drive_copies (application_id);
alter table drive_copies enable row level security;

-- The candidate list, the weekly exports, and the note an account keeps after the list has moved to another one.
create table if not exists drive_files (
  id              uuid primary key default gen_random_uuid(),
  account_id      uuid not null references drive_accounts (id) on delete restrict,
  kind            text not null check (kind in ('list', 'note', 'export')),
  drive_id        text not null unique,
  file_name       text not null,
  status          text not null default 'uploading' check (status in ('uploading', 'saved', 'missing')),
  saved_at        timestamptz,
  remove_asked_at timestamptz,
  remove_problem  text,
  created_at      timestamptz not null default now()
);
create index if not exists drive_files_account_idx on drive_files (account_id, kind);
alter table drive_files enable row level security;

-- Each run of the backup. Only one can be running.
create table if not exists drive_runs (
  id          uuid primary key default gen_random_uuid(),
  kind        text not null check (kind in ('daily', 'more', 'manual', 'removal')),
  started_by  uuid references users (id) on delete set null,
  status      text not null default 'running' check (status in ('running', 'ok', 'failed')),
  copied      integer not null default 0,
  waiting     integer not null default 0,
  -- It stopped for time, so the next run carries on.
  more        boolean not null default false,
  problem     text,
  -- What admins were told about in this run, so they aren't told again too soon.
  told        text[] not null default '{}',
  started_at  timestamptz not null default now(),
  finished_at timestamptz
);
create unique index if not exists drive_runs_running_idx on drive_runs (status) where status = 'running';
create index if not exists drive_runs_started_idx on drive_runs (started_at desc);
alter table drive_runs enable row level security;

-- HR's own folder names. Empty: the department's or the job's name is used.
alter table departments add column if not exists drive_folder text check (length(drive_folder) between 1 and 100);
alter table job_openings add column if not exists drive_folder text check (length(drive_folder) between 1 and 100);
create unique index if not exists departments_drive_folder_idx on departments (lower(drive_folder)) where drive_folder is not null;
