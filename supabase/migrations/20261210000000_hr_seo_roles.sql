-- ---------------------------------------------------------------------------
-- Roles: owner (everything), admin (careers, inbox, SEO), editor (content and blog).
-- ---------------------------------------------------------------------------
alter table admins drop constraint if exists admins_role_check;
alter table admins add constraint admins_role_check check (role in ('owner', 'admin', 'editor'));

-- ---------------------------------------------------------------------------
-- Applicant tracking: a status per hiring stage, who moved it last, a rating and notes.
-- ---------------------------------------------------------------------------
alter table job_applications drop constraint if exists job_applications_status_check;
update job_applications set status = 'shortlisted' where status = 'reviewed';
alter table job_applications
  add constraint job_applications_status_check
  check (status in ('new', 'shortlisted', 'interviewing', 'selected', 'rejected'));

alter table job_applications rename column reviewed_by to status_changed_by;
alter table job_applications rename column reviewed_at to status_changed_at;
alter table job_applications add column if not exists rating smallint check (rating between 1 and 5);

create table if not exists application_notes (
  id             uuid primary key default gen_random_uuid(),
  application_id uuid not null references job_applications (id) on delete cascade,
  author_id      uuid references users (id) on delete set null,
  body           text not null check (length(body) between 1 and 4000),
  created_at     timestamptz not null default now()
);
create index if not exists application_notes_application_idx on application_notes (application_id, created_at);

alter table job_openings add column if not exists requirements text[] not null default '{}';

-- ---------------------------------------------------------------------------
-- Site-wide SEO
-- ---------------------------------------------------------------------------
alter table site_settings
  add column if not exists title_template           text not null default '%s — Wispa Digital',
  add column if not exists robots_index             boolean not null default true,
  add column if not exists twitter_handle           text,
  add column if not exists google_site_verification text;
