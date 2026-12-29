-- HR: a second check of each CV against every live job, beside its score. Safe to re-run. Read by the server only.
--
-- Adds two empty tables and two empty columns on the CV worker's own row. No applicant, score or job is changed. The
-- worker fills the tables by itself, only from CVs we are allowed to check. It gives no points and moves nobody.

-- How often each skill of the live jobs comes up in a person's CV. Only the numbers are kept, never the CV's text.
create table if not exists cv_skill_counts (
  application_id uuid primary key references job_applications (id) on delete cascade,
  -- The file that was read, and which skills were looked for: when either changes, the CV is read again.
  cv_path        text not null,
  terms_key      text not null,
  -- Null: the file couldn't be opened, so it is tried again a day later.
  counts         jsonb,
  read_at        timestamptz not null default now()
);
alter table cv_skill_counts enable row level security;

-- How close each CV is to each live job, out of 100, with when it was worked out and in which round.
create table if not exists cv_job_matches (
  application_id uuid not null references job_applications (id) on delete cascade,
  job_id         uuid not null references job_openings (id) on delete cascade,
  match          numeric(4, 1) not null check (match between 0 and 100),
  version        integer not null check (version > 0),
  checked_at     timestamptz not null default now(),
  primary key (application_id, job_id)
);
create index if not exists cv_job_matches_job_idx on cv_job_matches (job_id);
alter table cv_job_matches enable row level security;

-- The last round's number, and what it was worked out from, so an unchanged round is skipped.
alter table cv_screening_worker add column if not exists match_version integer not null default 0;
alter table cv_screening_worker add column if not exists match_key text;
