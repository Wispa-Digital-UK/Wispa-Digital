-- HR: Talent Pool and Withdrawn, time limits, the people behind a job, offers, quicker interview feedback, possible
-- duplicates, and an optional approval before a job goes live. Safe to re-run. Read by the server only.
--
-- Adds three tables and new empty columns. No row is changed or removed: nobody is moved, joined or emailed by this.
-- Rules that already exist are widened, never narrowed. Everything new is off or empty until HR uses it.

-- ---------------------------------------------------------------------------
-- Stages: Talent Pool and Withdrawn, and where someone was before they withdrew.
-- ---------------------------------------------------------------------------
alter table job_applications drop constraint if exists job_applications_status_check;
alter table job_applications add constraint job_applications_status_check
  check (status in ('new', 'shortlisted', 'waitlist', 'interviewing', 'selected', 'rejected', 'talent_pool', 'withdrawn'));
alter table job_applications add column if not exists withdrawn_at timestamptz;
alter table job_applications add column if not exists withdrawn_from text;
alter table job_applications drop constraint if exists job_applications_withdrawn_from_check;
alter table job_applications add constraint job_applications_withdrawn_from_check
  check (withdrawn_from is null or withdrawn_from in ('new', 'shortlisted', 'waitlist', 'interviewing', 'selected'));

-- Until when someone in the Talent Pool has agreed that we keep their details. Empty: nobody has asked them.
alter table job_applications add column if not exists keep_until date;
-- The earlier application a Talent Pool person's new one was made from.
alter table job_applications add column if not exists copied_from uuid references job_applications (id) on delete set null;
-- When their job's recruiter was last told that they have waited too long.
alter table job_applications add column if not exists late_reminded_at timestamptz;

alter table application_decisions drop constraint if exists application_decisions_kind_check;
alter table application_decisions add constraint application_decisions_kind_check
  check (kind in ('move', 'undo', 'reopen', 'interview', 'back'));

-- ---------------------------------------------------------------------------
-- The people behind a job, and its approval. The approval is only asked for when it is switched on in Settings.
-- ---------------------------------------------------------------------------
alter table job_openings add column if not exists recruiter_id uuid references users (id) on delete set null;
alter table job_openings add column if not exists hiring_manager_id uuid references users (id) on delete set null;
alter table job_openings add column if not exists approval_asked_at timestamptz;
alter table job_openings add column if not exists approved_at timestamptz;
alter table job_openings add column if not exists approved_by uuid references users (id) on delete set null;

-- One row at most; without it the built-in limits are used. Limits are in days.
create table if not exists hiring_settings (
  id               boolean primary key default true check (id),
  review_days      smallint not null default 2 check (review_days between 1 and 90),
  shortlisted_days smallint not null default 2 check (shortlisted_days between 1 and 90),
  waitlist_days    smallint not null default 14 check (waitlist_days between 1 and 365),
  interview_days   smallint not null default 5 check (interview_days between 1 and 90),
  offer_days       smallint not null default 3 check (offer_days between 1 and 90),
  feedback_days    smallint not null default 1 check (feedback_days between 1 and 30),
  job_approval     boolean not null default false,
  updated_by       uuid references users (id) on delete set null,
  updated_at       timestamptz not null default now()
);
alter table hiring_settings enable row level security;

-- ---------------------------------------------------------------------------
-- Interviews: by phone, didn't turn up, why a round was booked without the go-ahead, and three ratings in half points.
-- The old `rating` stays (it is the average, rounded), so earlier feedback reads as before.
-- ---------------------------------------------------------------------------
alter table interviews drop constraint if exists interviews_status_check;
alter table interviews add constraint interviews_status_check check (status in ('scheduled', 'completed', 'cancelled', 'rescheduled', 'no_show'));
alter table interviews drop constraint if exists interviews_meeting_provider_check;
alter table interviews add constraint interviews_meeting_provider_check
  check (meeting_provider in ('google_meet', 'calcom', 'zoom', 'microsoft_teams', 'manual', 'in_person', 'phone'));
alter table interviews drop constraint if exists interviews_place_check;
alter table interviews add constraint interviews_place_check check (
  (meeting_provider = 'in_person' and location is not null) or meeting_provider = 'phone'
  or (meeting_provider not in ('in_person', 'phone') and meeting_url is not null)
);
alter table interviews add column if not exists round_reason text check (length(round_reason) <= 1000);
alter table interviews add column if not exists feedback_reminded_at timestamptz;

alter table interview_feedback drop constraint if exists interview_feedback_recommendation_check;
alter table interview_feedback add constraint interview_feedback_recommendation_check
  check (recommendation in ('strong_hire', 'hire', 'consider', 'no_hire', 'proceed', 'reject'));
alter table interview_feedback add column if not exists technical numeric(2, 1) check (technical between 1 and 5 and technical * 2 = floor(technical * 2));
alter table interview_feedback add column if not exists communication numeric(2, 1) check (communication between 1 and 5 and communication * 2 = floor(communication * 2));
alter table interview_feedback add column if not exists role_fit numeric(2, 1) check (role_fit between 1 and 5 and role_fit * 2 = floor(role_fit * 2));
alter table interview_feedback add column if not exists comments text check (length(comments) <= 8000);

-- ---------------------------------------------------------------------------
-- Offers. One open offer per applicant; an earlier one that ended stays as history. Whether a sent offer has run out
-- is worked out from its last day, and written down only when a new offer replaces it.
-- ---------------------------------------------------------------------------
create table if not exists offers (
  id             uuid primary key default gen_random_uuid(),
  application_id uuid not null references job_applications (id) on delete cascade,
  status         text not null default 'draft' check (status in ('draft', 'approved', 'sent', 'accepted', 'declined', 'expired')),
  salary         integer not null check (salary > 0),
  currency       text not null check (currency in ('GBP', 'PKR', 'USD', 'EUR', 'AED')),
  period         text not null check (period in ('month', 'year')),
  joining_date   date,
  expires_on     date not null,
  note           text check (length(note) <= 2000),
  decline_reason text check (length(decline_reason) <= 1000),
  created_by     uuid references users (id) on delete set null,
  approved_by    uuid references users (id) on delete set null,
  approved_at    timestamptz,
  sent_at        timestamptz,
  answered_at    timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint offers_approved_check check (status not in ('approved', 'sent', 'accepted') or approved_at is not null),
  constraint offers_sent_check check (status not in ('sent', 'accepted') or sent_at is not null)
);
create unique index if not exists offers_open_idx on offers (application_id) where status in ('draft', 'approved', 'sent', 'accepted');
create index if not exists offers_status_idx on offers (status, expires_on);
drop trigger if exists offers_set_updated_at on offers;
create trigger offers_set_updated_at before update on offers for each row execute function set_updated_at();
alter table offers enable row level security;

-- ---------------------------------------------------------------------------
-- The same person twice. An application joined to an earlier one for the same job points at it and is left out of the
-- lists; it keeps its own CV, scores and history, so taking them apart again is one change back. `cv_hash` tells that
-- two files are the same one.
-- ---------------------------------------------------------------------------
alter table job_applications add column if not exists joined_to uuid references job_applications (id) on delete set null;
alter table job_applications drop constraint if exists job_applications_joined_check;
alter table job_applications add constraint job_applications_joined_check check (joined_to is distinct from id);
alter table job_applications add column if not exists joined_at timestamptz;
alter table job_applications add column if not exists cv_hash text;
create index if not exists job_applications_joined_idx on job_applications (joined_to) where joined_to is not null;
create index if not exists job_applications_email_idx on job_applications (lower(email));
create index if not exists job_applications_cv_hash_idx on job_applications (cv_hash) where cv_hash is not null;

-- What HR said about two applications that look alike: the same person, or two people. `first_id` is the smaller id.
create table if not exists applicant_matches (
  first_id        uuid not null references job_applications (id) on delete cascade,
  second_id       uuid not null references job_applications (id) on delete cascade,
  same_person     boolean not null,
  decided_by      uuid references users (id) on delete set null,
  decided_by_name text not null,
  decided_at      timestamptz not null default now(),
  primary key (first_id, second_id),
  constraint applicant_matches_order_check check (first_id < second_id)
);
create index if not exists applicant_matches_second_idx on applicant_matches (second_id);
alter table applicant_matches enable row level security;

-- Which file a score is from. Empty on earlier scores, which are from the application's own CV. `source_id` is the
-- score of a joined application that this one repeats, when that file did best.
alter table cv_screenings add column if not exists cv_path text;
alter table cv_screenings add column if not exists cv_filename text;
alter table cv_screenings add column if not exists source_id uuid references cv_screenings (id) on delete set null;

-- ---------------------------------------------------------------------------
-- Four more candidate emails.
-- ---------------------------------------------------------------------------
alter table hr_email_templates drop constraint if exists hr_email_templates_key_check;
alter table hr_email_templates add constraint hr_email_templates_key_check
  check (key in ('application_received', 'shortlisted', 'rejection', 'offer', 'interview_invitation', 'interview_rescheduled', 'interview_cancelled',
                 'interview_reminder', 'waitlist', 'talent_pool', 'withdrawn', 'welcome'));
alter table email_log drop constraint if exists email_log_template_key_check;
alter table email_log add constraint email_log_template_key_check
  check (template_key is null or template_key in ('application_received', 'shortlisted', 'rejection', 'offer', 'interview_invitation',
    'interview_rescheduled', 'interview_cancelled', 'interview_reminder', 'waitlist', 'talent_pool', 'withdrawn', 'welcome'));
