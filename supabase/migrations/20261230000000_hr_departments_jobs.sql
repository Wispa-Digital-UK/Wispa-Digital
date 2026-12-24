-- HR, phase 1: departments and job statuses. Safe to re-run. Read by the server only.
--
-- A job opening now belongs to a department from a managed list, and its status (draft, open, paused or closed) is
-- the one source of truth for the Careers page: only open jobs are listed and take applications. Every existing job,
-- application and note is kept.

-- ---------------------------------------------------------------------------
-- Departments, managed in Hiring › Settings. One with jobs can be switched off but not deleted.
-- ---------------------------------------------------------------------------
create table if not exists departments (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (length(name) between 1 and 60),
  slug       text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  color      text not null default 'slate'
             check (color in ('cyan', 'teal', 'sky', 'violet', 'fuchsia', 'amber', 'rose', 'emerald', 'slate')),
  active     boolean not null default true,
  created_by uuid references users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists departments_name_key on departments (lower(name));

drop trigger if exists departments_set_updated_at on departments;
create trigger departments_set_updated_at before update on departments for each row execute function set_updated_at();
alter table departments enable row level security;

-- The starting list. Names jobs already use are added below as they are: merging them is HR's call.
insert into departments (name, slug, color) values
  ('Engineering', 'engineering', 'cyan'),
  ('Design', 'design', 'fuchsia'),
  ('Marketing', 'marketing', 'amber'),
  ('Sales', 'sales', 'emerald'),
  ('Operations', 'operations', 'sky'),
  ('HR', 'hr', 'rose'),
  ('Finance', 'finance', 'teal'),
  ('Other', 'other', 'slate')
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Job openings: a department, a status with when it was published and closed, who created it, how many people
-- are wanted and an optional pay range in whole pounds a year. `salary_range` stays as the text shown on the site
-- when it is filled in. The application deadline is still `closes_at`.
-- ---------------------------------------------------------------------------
alter table job_openings
  add column if not exists department_id   uuid references departments (id) on delete restrict,
  add column if not exists status          text not null default 'draft',
  add column if not exists published_at    timestamptz,
  add column if not exists closed_at       timestamptz,
  add column if not exists created_by      uuid references users (id) on delete set null,
  add column if not exists positions_count integer not null default 1,
  add column if not exists salary_min      integer,
  add column if not exists salary_max      integer;

alter table job_openings drop constraint if exists job_openings_status_check;
alter table job_openings add constraint job_openings_status_check check (status in ('draft', 'open', 'paused', 'closed'));
alter table job_openings drop constraint if exists job_openings_positions_check;
alter table job_openings add constraint job_openings_positions_check check (positions_count between 1 and 99);
alter table job_openings drop constraint if exists job_openings_salary_check;
alter table job_openings add constraint job_openings_salary_check check (
  (salary_min is null or salary_min >= 0)
  and (salary_max is null or salary_max >= 0)
  and (salary_min is null or salary_max is null or salary_max >= salary_min)
);

do $$
begin
  -- Each department typed on a job becomes a managed one, and the job points at it. The text column stays (no longer
  -- required) so the version of the site still running until the deploy keeps reading it; a later migration drops it.
  if exists (
    select 1 from information_schema.columns
    where table_schema = current_schema() and table_name = 'job_openings' and column_name = 'department'
  ) then
    insert into departments (name, slug)
    select distinct on (lower(trim(department)))
      trim(department),
      trim(both '-' from regexp_replace(replace(lower(trim(department)), '&', ' and '), '[^a-z0-9]+', '-', 'g'))
    from job_openings
    where department_id is null and regexp_replace(lower(department), '[^a-z0-9]', '', 'g') <> ''
    order by lower(trim(department)), department
    on conflict do nothing;

    update job_openings j set department_id = d.id
    from departments d
    where j.department_id is null
      and (
        lower(d.name) = lower(trim(j.department))
        or d.slug = trim(both '-' from regexp_replace(replace(lower(trim(j.department)), '&', ' and '), '[^a-z0-9]+', '-', 'g'))
      );

    alter table job_openings alter column department drop not null;
  end if;

  update job_openings set department_id = (select id from departments where slug = 'other') where department_id is null;

  -- Status from the old open switch, once: open stays open; a closed job people applied to was public, so it is
  -- closed; one nobody applied to is a draft. Dates are taken from the job so nothing looks newly changed.
  if exists (
    select 1 from information_schema.columns
    where table_schema = current_schema() and table_name = 'job_openings' and column_name = 'is_open' and is_generated = 'NEVER'
  ) then
    alter table job_openings disable trigger job_openings_set_updated_at;
    update job_openings j set
      status = case when j.is_open then 'open' when a.applied then 'closed' else 'draft' end,
      published_at = case when j.is_open or a.applied then j.created_at end,
      closed_at = case when not j.is_open and a.applied then j.updated_at end
    from (
      select o.id, exists (select 1 from job_applications x where x.job_id = o.id) as applied from job_openings o
    ) a
    where a.id = j.id;
    alter table job_openings enable trigger job_openings_set_updated_at;

    -- The switch now follows the status and can't be set by hand. Reads of it keep working until the deploy.
    drop index if exists job_openings_public_idx;
    alter table job_openings drop column is_open;
    alter table job_openings add column is_open boolean generated always as (status = 'open') stored;
  end if;
end;
$$;

alter table job_openings alter column department_id set not null;
create index if not exists job_openings_status_idx on job_openings (status, sort_order);
create index if not exists job_openings_department_idx on job_openings (department_id);

-- ---------------------------------------------------------------------------
-- The "careers" permission is split into "jobs" and "applicants". A role row saved on the Users page keeps what it
-- allowed (no role has a saved row today; the defaults already carry the new names).
-- ---------------------------------------------------------------------------
update role_permissions rp set permissions = array(
  select distinct p from (
    select unnest(rp.permissions) as p
    union all
    select v.granted
    from unnest(rp.permissions) as c
    join (values
      ('careers:view', 'jobs:view'), ('careers:view', 'applicants:view'),
      ('careers:create', 'jobs:create'),
      ('careers:edit', 'jobs:edit'), ('careers:edit', 'applicants:edit'),
      ('careers:delete', 'jobs:delete'), ('careers:delete', 'applicants:delete'),
      ('careers:publish', 'jobs:publish')
    ) as v (old, granted) on v.old = c
  ) kept
  where p not like 'careers:%'
  order by p
)
where exists (select 1 from unnest(rp.permissions) as c where c like 'careers:%');
