-- HR, phase 3: interviews. Safe to re-run. Read by the server only.
--
-- An interview belongs to one application, has any number of rounds, and lists its interviewers as rows (not an
-- array of ids), so each can be checked and each leaves their own feedback. Times are stored in UTC with the zone they
-- were planned in. Project meetings (`meetings`) are left alone: they belong to clients.

create table if not exists interviews (
  id                     uuid primary key default gen_random_uuid(),
  application_id         uuid not null references job_applications (id) on delete cascade,
  job_id                 uuid references job_openings (id) on delete set null,
  title                  text not null check (length(title) between 1 and 120),
  interview_type         text not null default 'screening'
                         check (interview_type in ('screening', 'technical', 'cultural', 'portfolio', 'final', 'other')),
  round_number           integer not null default 1 check (round_number between 1 and 50),
  starts_at              timestamptz not null,
  ends_at                timestamptz not null,
  time_zone              text not null default 'Europe/London',
  meeting_provider       text not null
                         check (meeting_provider in ('google_meet', 'calcom', 'zoom', 'microsoft_teams', 'manual', 'in_person')),
  meeting_url            text check (meeting_url is null or meeting_url ~ '^https://'),
  location               text check (location is null or length(location) <= 300),
  status                 text not null default 'scheduled' check (status in ('scheduled', 'completed', 'cancelled', 'rescheduled')),
  confirmation_status    text not null default 'pending' check (confirmation_status in ('pending', 'confirmed', 'declined')),
  confirmation_token     text unique,
  confirmed_at           timestamptz,
  candidate_instructions text check (candidate_instructions is null or length(candidate_instructions) <= 2000),
  internal_notes         text check (internal_notes is null or length(internal_notes) <= 4000),
  cancel_reason          text check (cancel_reason is null or length(cancel_reason) <= 1000),
  cal_booking_uid        text unique,
  email_sent_at          timestamptz,
  reminder_day_sent_at   timestamptz,
  reminder_hour_sent_at  timestamptz,
  completed_at           timestamptz,
  cancelled_at           timestamptz,
  -- The form's one-time key: pressing Schedule twice makes one interview.
  request_key            uuid unique,
  created_by             uuid references users (id) on delete set null,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now(),
  constraint interviews_time_check check (ends_at > starts_at and ends_at <= starts_at + interval '12 hours'),
  constraint interviews_place_check check (
    (meeting_provider = 'in_person' and location is not null) or (meeting_provider <> 'in_person' and meeting_url is not null)
  )
);
create index if not exists interviews_application_idx on interviews (application_id, starts_at);
create index if not exists interviews_starts_idx on interviews (starts_at) where status in ('scheduled', 'rescheduled');
create index if not exists interviews_status_idx on interviews (status, starts_at desc);

drop trigger if exists interviews_set_updated_at on interviews;
create trigger interviews_set_updated_at before update on interviews for each row execute function set_updated_at();
alter table interviews enable row level security;

-- Who interviews: admins only. Being on an interview is what lets someone without Hiring access open it.
create table if not exists interview_participants (
  interview_id uuid not null references interviews (id) on delete cascade,
  user_id      uuid not null references users (id) on delete cascade,
  created_at   timestamptz not null default now(),
  primary key (interview_id, user_id)
);
create index if not exists interview_participants_user_idx on interview_participants (user_id);
alter table interview_participants enable row level security;

-- One piece of feedback per interviewer per interview; it can be edited until the candidate is decided.
create table if not exists interview_feedback (
  id             uuid primary key default gen_random_uuid(),
  interview_id   uuid not null references interviews (id) on delete cascade,
  interviewer_id uuid not null references users (id) on delete cascade,
  rating         smallint not null check (rating between 1 and 5),
  strengths      text check (strengths is null or length(strengths) <= 4000),
  concerns       text check (concerns is null or length(concerns) <= 4000),
  recommendation text not null check (recommendation in ('strong_hire', 'hire', 'consider', 'no_hire')),
  submitted_at   timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (interview_id, interviewer_id)
);
drop trigger if exists interview_feedback_set_updated_at on interview_feedback;
create trigger interview_feedback_set_updated_at before update on interview_feedback for each row execute function set_updated_at();
alter table interview_feedback enable row level security;

-- ---------------------------------------------------------------------------
-- Interview emails: logged against the interview and its application.
-- ---------------------------------------------------------------------------
alter table email_log add column if not exists interview_id uuid references interviews (id) on delete set null;
create index if not exists email_log_interview_idx on email_log (interview_id, created_at desc) where interview_id is not null;

alter table email_log drop constraint if exists email_log_kind_check;
alter table email_log add constraint email_log_kind_check
  check (kind in ('reply', 'proposal', 'invoice', 'reminder', 'auto_reply', 'enquiry_alert', 'digest', 'meeting', 'deliverable', 'team_alert',
                  'message', 'team_request', 'meeting_reminder', 'candidate', 'interview', 'interview_reminder'));
