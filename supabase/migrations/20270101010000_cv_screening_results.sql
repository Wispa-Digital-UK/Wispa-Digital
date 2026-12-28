-- HR, CV screening part 2: the queue of CVs waiting to be compared with their job, and the results. Safe to re-run.
-- Read by the server only.
--
-- Only adds: three new tables and four columns on job_applications. Nothing existing is changed or removed, and
-- nobody's stage is touched. Everyone who applied before this starts with screening_allowed = false, so no CV already
-- here is checked unless HR switches it on for that person.

-- ---------------------------------------------------------------------------
-- Per applicant: whether their CV may be checked automatically (the form told them, or HR did), and HR's own say over the result.
-- ---------------------------------------------------------------------------
alter table job_applications add column if not exists screening_allowed boolean not null default false;
alter table job_applications add column if not exists screening_override text;
alter table job_applications add column if not exists screening_override_by uuid references users (id) on delete set null;
alter table job_applications add column if not exists screening_override_at timestamptz;
alter table job_applications drop constraint if exists job_applications_screening_override_check;
alter table job_applications add constraint job_applications_screening_override_check
  check (screening_override is null or screening_override in ('include', 'exclude'));

-- ---------------------------------------------------------------------------
-- Work to do: at most one row per applicant, so a CV can't be queued twice. The row goes once its result is saved;
-- 'review' (the CV can't be read) and 'failed' (the check kept failing) stay until someone rechecks.
-- ---------------------------------------------------------------------------
create table if not exists cv_screening_tasks (
  application_id uuid primary key references job_applications (id) on delete cascade,
  job_id         uuid not null references job_openings (id) on delete cascade,
  criteria_id    uuid references job_screening_criteria (id) on delete cascade,
  status         text not null default 'queued' check (status in ('queued', 'checking', 'review', 'failed')),
  attempts       smallint not null default 0,
  run_after      timestamptz not null default now(),
  error          text,
  requested_by   uuid references users (id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists cv_screening_tasks_status_idx on cv_screening_tasks (status, run_after);
create index if not exists cv_screening_tasks_job_idx on cv_screening_tasks (job_id, status);
drop trigger if exists cv_screening_tasks_set_updated_at on cv_screening_tasks;
create trigger cv_screening_tasks_set_updated_at before update on cv_screening_tasks for each row execute function set_updated_at();
alter table cv_screening_tasks enable row level security;

-- ---------------------------------------------------------------------------
-- Results. Each check of a CV adds a row and never edits what an earlier one found; `latest` marks the current one.
-- The five parts run from 0 to 1, and are null when there was nothing to judge. Only `score`, which is the parts
-- times the job's weights, is worked out again when HR changes the weights.
-- ---------------------------------------------------------------------------
create table if not exists cv_screenings (
  id                  uuid primary key default gen_random_uuid(),
  application_id      uuid not null references job_applications (id) on delete cascade,
  job_id              uuid not null references job_openings (id) on delete cascade,
  criteria_id         uuid not null references job_screening_criteria (id) on delete cascade,
  score               smallint check (score between 0 and 100),
  part_required       real check (part_required between 0 and 1),
  part_experience     real check (part_experience between 0 and 1),
  part_preferred      real check (part_preferred between 0 and 1),
  part_portfolio      real check (part_portfolio between 0 and 1),
  part_qualifications real check (part_qualifications between 0 and 1),
  assessments         jsonb not null default '[]'::jsonb check (jsonb_typeof(assessments) = 'array'),
  matched_skills      text[] not null default '{}',
  experience_years    real,
  experience_summary  text,
  summary             text not null,
  needs_review        boolean not null default false,
  review_reasons      text[] not null default '{}',
  requested_by        uuid references users (id) on delete set null,
  latest              boolean not null default true,
  created_at          timestamptz not null default now()
);
create unique index if not exists cv_screenings_latest_idx on cv_screenings (application_id) where latest;
create index if not exists cv_screenings_application_idx on cv_screenings (application_id, created_at desc);
create index if not exists cv_screenings_job_score_idx on cv_screenings (job_id, score desc) where latest;
create index if not exists cv_screenings_score_idx on cv_screenings (score desc) where latest;
alter table cv_screenings enable row level security;

-- ---------------------------------------------------------------------------
-- One row for the background worker: stops two runs overlapping, and keeps what went wrong last for HR to see.
-- ---------------------------------------------------------------------------
create table if not exists cv_screening_worker (
  id            boolean primary key default true check (id),
  running_until timestamptz not null default now(),
  last_run_at   timestamptz,
  problem       text
);
insert into cv_screening_worker (id) values (true) on conflict (id) do nothing;
alter table cv_screening_worker enable row level security;
