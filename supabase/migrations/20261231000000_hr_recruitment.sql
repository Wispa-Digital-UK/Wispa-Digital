-- HR, phase 2: recruitment workspaces. Safe to re-run. Read by the server only.
--
-- Applications keep their stage (new, shortlisted, interviewing, selected, rejected) and gain when each decision was
-- made, why someone was turned down, and how far a selected candidate has got towards starting. Hiring progress is
-- kept apart from the stage: being selected is not being hired. Every existing application and note is kept.

-- ---------------------------------------------------------------------------
-- Applications
-- ---------------------------------------------------------------------------
alter table job_applications
  add column if not exists source             text not null default 'careers',
  add column if not exists shortlisted_at     timestamptz,
  add column if not exists selected_at        timestamptz,
  add column if not exists rejected_at        timestamptz,
  add column if not exists rejected_from      text,
  add column if not exists rejection_reason   text,
  add column if not exists hiring_progress    text,
  add column if not exists hiring_progress_at timestamptz,
  add column if not exists hired_at           timestamptz;

alter table job_applications drop constraint if exists job_applications_source_check;
alter table job_applications add constraint job_applications_source_check
  check (source in ('careers', 'referral', 'linkedin', 'job_board', 'agency', 'direct', 'other'));
alter table job_applications drop constraint if exists job_applications_rejected_from_check;
alter table job_applications add constraint job_applications_rejected_from_check
  check (rejected_from is null or rejected_from in ('new', 'shortlisted', 'interviewing', 'selected'));
alter table job_applications drop constraint if exists job_applications_rejection_reason_check;
alter table job_applications add constraint job_applications_rejection_reason_check
  check (rejection_reason is null or length(rejection_reason) <= 1000);
alter table job_applications drop constraint if exists job_applications_hiring_progress_check;
alter table job_applications add constraint job_applications_hiring_progress_check
  check (hiring_progress is null or hiring_progress in ('selected', 'offer_pending', 'offer_sent', 'offer_accepted', 'hired', 'offer_declined'));

-- The decision dates of applications already in a stage come from when they were moved there; earlier stages they
-- passed through weren't recorded, so those stay empty.
update job_applications set shortlisted_at = coalesce(status_changed_at, created_at)
where status = 'shortlisted' and shortlisted_at is null;
update job_applications set selected_at = coalesce(status_changed_at, created_at)
where status = 'selected' and selected_at is null;
update job_applications set rejected_at = coalesce(status_changed_at, created_at)
where status = 'rejected' and rejected_at is null;
update job_applications set hiring_progress = 'selected', hiring_progress_at = selected_at
where status = 'selected' and hiring_progress is null;

create index if not exists job_applications_stage_idx on job_applications (status, status_changed_at desc);

-- ---------------------------------------------------------------------------
-- Candidate emails: logged against the application, so its profile shows what was sent and a failed one can be
-- sent again. Rejections are only ever sent by hand, after HR has read them.
-- ---------------------------------------------------------------------------
alter table email_log add column if not exists application_id uuid references job_applications (id) on delete set null;
create index if not exists email_log_application_idx on email_log (application_id, created_at desc) where application_id is not null;

-- Which candidate template an email started from, so the Selected and Rejected workspaces can show offer and
-- rejection emails apart from the rest.
alter table email_log add column if not exists template_key text;
alter table email_log drop constraint if exists email_log_template_key_check;
alter table email_log add constraint email_log_template_key_check
  check (template_key is null or template_key in ('application_received', 'shortlisted', 'rejection', 'offer', 'interview_invitation',
                                                  'interview_rescheduled', 'interview_cancelled', 'interview_reminder'));

alter table job_applications add column if not exists rejection_email_id uuid references email_log (id) on delete set null;

alter table email_log drop constraint if exists email_log_kind_check;
alter table email_log add constraint email_log_kind_check
  check (kind in ('reply', 'proposal', 'invoice', 'reminder', 'auto_reply', 'enquiry_alert', 'digest', 'meeting', 'deliverable', 'team_alert',
                  'message', 'team_request', 'meeting_reminder', 'candidate'));

-- ---------------------------------------------------------------------------
-- Candidate email templates, edited in Hiring › Settings. No row means the built-in wording; each send can still be
-- changed before it goes.
-- ---------------------------------------------------------------------------
create table if not exists hr_email_templates (
  key        text primary key check (key in ('application_received', 'shortlisted', 'rejection', 'offer', 'interview_invitation',
                                             'interview_rescheduled', 'interview_cancelled', 'interview_reminder')),
  subject    text not null check (length(subject) between 1 and 200),
  body       text not null check (length(body) between 1 and 10000),
  updated_by uuid references users (id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table hr_email_templates enable row level security;
