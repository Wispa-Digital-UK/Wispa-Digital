-- HR, scoring setup: pay in other currencies, the Waitlist stage, a scoring setup per job, scores out of 100 with a
-- suggestion, HR's corrections, and a history of every decision. Safe to re-run. Read by the server only.
--
-- Adds three tables and new columns. No row is changed or removed: existing jobs stay in pounds a year, everyone keeps
-- their stage, and every earlier score stays in the screening history. Three existing rules are widened, never
-- narrowed: an applicant's stage and the stage they were rejected from may also be 'waitlist', their source may also
-- be 'email', and a result may point at a scoring setup instead of the old criteria.

-- ---------------------------------------------------------------------------
-- Pay: the currency and whether the figures are per month or per year.
-- ---------------------------------------------------------------------------
alter table job_openings add column if not exists salary_currency text not null default 'GBP';
alter table job_openings add column if not exists salary_period text not null default 'year';
alter table job_openings drop constraint if exists job_openings_salary_currency_check;
alter table job_openings add constraint job_openings_salary_currency_check check (salary_currency in ('GBP', 'PKR', 'USD', 'EUR', 'AED'));
alter table job_openings drop constraint if exists job_openings_salary_period_check;
alter table job_openings add constraint job_openings_salary_period_check check (salary_period in ('month', 'year'));

-- ---------------------------------------------------------------------------
-- Applicants: the Waitlist stage, and Email as a source.
-- ---------------------------------------------------------------------------
alter table job_applications drop constraint if exists job_applications_status_check;
alter table job_applications add constraint job_applications_status_check
  check (status in ('new', 'shortlisted', 'waitlist', 'interviewing', 'selected', 'rejected'));
alter table job_applications drop constraint if exists job_applications_rejected_from_check;
alter table job_applications add constraint job_applications_rejected_from_check
  check (rejected_from is null or rejected_from in ('new', 'shortlisted', 'waitlist', 'interviewing', 'selected'));
alter table job_applications drop constraint if exists job_applications_source_check;
alter table job_applications add constraint job_applications_source_check
  check (source in ('careers', 'referral', 'linkedin', 'job_board', 'agency', 'direct', 'email', 'other'));

-- ---------------------------------------------------------------------------
-- A job's scoring setup: its categories, skills, points and limits, as one document. The draft has no version and can
-- be changed. Approving it makes the next version, which is never edited, so a score always points at exactly what it
-- was worked out with. The highest version is the one in use.
-- ---------------------------------------------------------------------------
create table if not exists job_scoring (
  id          uuid primary key default gen_random_uuid(),
  job_id      uuid not null references job_openings (id) on delete cascade,
  version     integer check (version >= 1),
  setup       jsonb not null check (jsonb_typeof(setup) = 'object'),
  updated_by  uuid references users (id) on delete set null,
  approved_by uuid references users (id) on delete set null,
  approved_at timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint job_scoring_approved_check check ((version is null) = (approved_at is null))
);
create unique index if not exists job_scoring_version_idx on job_scoring (job_id, version) where version is not null;
create unique index if not exists job_scoring_draft_idx on job_scoring (job_id) where version is null;
drop trigger if exists job_scoring_set_updated_at on job_scoring;
create trigger job_scoring_set_updated_at before update on job_scoring for each row execute function set_updated_at();
alter table job_scoring enable row level security;

-- ---------------------------------------------------------------------------
-- Results. The new ones sit beside the old in the same history. `total` is the score with every unknown fact counted
-- as nothing, `total_high` with every unknown fact counted in full; they are the same once nothing is left to check.
-- `result` keeps what was found, with the CV's own words, and the points it gave.
-- ---------------------------------------------------------------------------
alter table cv_screening_tasks add column if not exists scoring_id uuid references job_scoring (id) on delete cascade;
alter table cv_screenings alter column criteria_id drop not null;
alter table cv_screenings add column if not exists scoring_id uuid references job_scoring (id) on delete cascade;
alter table cv_screenings add column if not exists total numeric(4, 1) check (total between 0 and 100);
alter table cv_screenings add column if not exists total_high numeric(4, 1) check (total_high between 0 and 100);
alter table cv_screenings add column if not exists suggestion text;
alter table cv_screenings add column if not exists facts_to_check smallint not null default 0;
alter table cv_screenings add column if not exists result jsonb;
alter table cv_screenings drop constraint if exists cv_screenings_suggestion_check;
alter table cv_screenings add constraint cv_screenings_suggestion_check
  check (suggestion is null or suggestion in ('accept', 'waitlist', 'over_experienced', 'reject', 'check'));
alter table cv_screenings drop constraint if exists cv_screenings_basis_check;
alter table cv_screenings add constraint cv_screenings_basis_check check (criteria_id is not null or scoring_id is not null);
create index if not exists cv_screenings_job_total_idx on cv_screenings (job_id, total desc) where latest;

-- What HR corrected about an applicant, one row per change, newest last. `value` null goes back to what the CV shows.
create table if not exists cv_fact_corrections (
  id             uuid primary key default gen_random_uuid(),
  application_id uuid not null references job_applications (id) on delete cascade,
  fact           text not null,
  value          jsonb,
  previous       jsonb,
  corrected_by   uuid references users (id) on delete set null,
  corrected_by_name text not null,
  created_at     timestamptz not null default now()
);
create index if not exists cv_fact_corrections_application_idx on cv_fact_corrections (application_id, created_at);
alter table cv_fact_corrections enable row level security;

-- ---------------------------------------------------------------------------
-- Every change of stage: from, to, who, when, what was suggested then, and why. Rows can't be edited or deleted. They
-- go only with the application itself, when someone's data is erased.
-- ---------------------------------------------------------------------------
create table if not exists application_decisions (
  id              uuid primary key default gen_random_uuid(),
  application_id  uuid not null references job_applications (id) on delete cascade,
  from_stage      text not null,
  to_stage        text not null,
  kind            text not null default 'move' check (kind in ('move', 'undo', 'reopen', 'interview')),
  suggestion      text,
  total           numeric(4, 1),
  against         boolean not null default false,
  reason          text,
  decided_by      uuid references users (id) on delete set null,
  decided_by_name text not null,
  created_at      timestamptz not null default clock_timestamp()
);
create index if not exists application_decisions_application_idx on application_decisions (application_id, created_at desc);
alter table application_decisions enable row level security;

create or replace function keep_history() returns trigger language plpgsql set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    -- The application went first, so this is the clean-up after it.
    if not exists (select 1 from job_applications where id = old.application_id) then return old; end if;
    raise exception 'Hiring history can''t be deleted.';
  end if;
  -- Deleting a team member's account clears the link to it; their name stays.
  if to_jsonb(new) - array['decided_by', 'corrected_by'] = to_jsonb(old) - array['decided_by', 'corrected_by']
     and coalesce(to_jsonb(new) ->> 'decided_by', to_jsonb(new) ->> 'corrected_by') is null then return new; end if;
  raise exception 'Hiring history can''t be changed.';
end $$;
drop trigger if exists application_decisions_keep on application_decisions;
create trigger application_decisions_keep before update or delete on application_decisions for each row execute function keep_history();
drop trigger if exists cv_fact_corrections_keep on cv_fact_corrections;
create trigger cv_fact_corrections_keep before update or delete on cv_fact_corrections for each row execute function keep_history();
