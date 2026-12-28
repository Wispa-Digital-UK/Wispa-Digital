-- HR, CV screening part 1: what each job looks for, and the questions its applicants answer. Safe to re-run. Read by
-- the server only.
--
-- Only adds: two new tables, one column on job_openings and one on job_applications, both with an empty default.
-- Nothing existing is changed or removed, and no job has screening switched on until HR does it. The results of
-- screening come in a later migration.

-- ---------------------------------------------------------------------------
-- A job's screening settings: whether its CVs are screened, how much each part of the score counts (always 100 in
-- all) and the score from which a candidate is recommended. No row means never set up.
-- ---------------------------------------------------------------------------
create table if not exists job_screening (
  job_id                uuid primary key references job_openings (id) on delete cascade,
  enabled               boolean not null default false,
  weight_required       smallint not null default 40 check (weight_required between 0 and 100),
  weight_experience     smallint not null default 25 check (weight_experience between 0 and 100),
  weight_preferred      smallint not null default 15 check (weight_preferred between 0 and 100),
  weight_portfolio      smallint not null default 10 check (weight_portfolio between 0 and 100),
  weight_qualifications smallint not null default 10 check (weight_qualifications between 0 and 100),
  recommended_score     smallint not null default 60 check (recommended_score between 0 and 100),
  updated_by            uuid references users (id) on delete set null,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  constraint job_screening_weights_check check (
    weight_required + weight_experience + weight_preferred + weight_portfolio + weight_qualifications = 100
  )
);
drop trigger if exists job_screening_set_updated_at on job_screening;
create trigger job_screening_set_updated_at before update on job_screening for each row execute function set_updated_at();
alter table job_screening enable row level security;

-- What a CV is compared with. A version is never edited: changing the criteria adds the next one, so a result always
-- points at exactly what it was scored against. The highest version is the current one.
create table if not exists job_screening_criteria (
  id                   uuid primary key default gen_random_uuid(),
  job_id               uuid not null references job_openings (id) on delete cascade,
  version              integer not null check (version >= 1),
  required_skills      text[] not null default '{}',
  preferred_skills     text[] not null default '{}',
  min_experience_years smallint check (min_experience_years is null or min_experience_years between 0 and 40),
  certifications       text[] not null default '{}',
  qualifications       text[] not null default '{}',
  portfolio            text[] not null default '{}',
  created_by           uuid references users (id) on delete set null,
  created_at           timestamptz not null default now(),
  unique (job_id, version)
);
alter table job_screening_criteria enable row level security;

-- ---------------------------------------------------------------------------
-- Screening questions: asked on the job's application form. The answers are kept with the wording they were asked in,
-- as [{"question": "…", "answer": "…"}], so editing the job later never changes what someone answered.
-- ---------------------------------------------------------------------------
alter table job_openings add column if not exists screening_questions text[] not null default '{}';
alter table job_applications add column if not exists screening_answers jsonb not null default '[]'::jsonb;
alter table job_applications drop constraint if exists job_applications_screening_answers_check;
alter table job_applications add constraint job_applications_screening_answers_check check (jsonb_typeof(screening_answers) = 'array');
