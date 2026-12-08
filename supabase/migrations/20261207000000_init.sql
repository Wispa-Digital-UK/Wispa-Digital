-- Wispa Digital: initial schema.
-- Applied by `npm run db:migrate` (tracked in schema_migrations). Safe to re-run.
-- All access goes through the server (pg + service role). RLS is enabled with no
-- policies, so Supabase's public Data API (anon key) cannot read or write anything.

create extension if not exists pgcrypto;

-- Keeps updated_at current on content tables.
create or replace function set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Better Auth (field names mapped to snake_case in src/lib/auth.ts)
-- ---------------------------------------------------------------------------
create table if not exists users (
  id             uuid primary key default gen_random_uuid(),
  name           text not null,
  email          text not null unique,
  email_verified boolean not null default false,
  image          text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table if not exists sessions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references users (id) on delete cascade,
  token      text not null unique,
  expires_at timestamptz not null,
  ip_address text,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists sessions_user_id_idx on sessions (user_id);

create table if not exists accounts (
  id                       uuid primary key default gen_random_uuid(),
  user_id                  uuid not null references users (id) on delete cascade,
  account_id               text not null,
  provider_id              text not null,
  access_token             text,
  refresh_token            text,
  id_token                 text,
  access_token_expires_at  timestamptz,
  refresh_token_expires_at timestamptz,
  scope                    text,
  password                 text,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now()
);
create index if not exists accounts_user_id_idx on accounts (user_id);

create table if not exists verifications (
  id         uuid primary key default gen_random_uuid(),
  identifier text not null,
  value      text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists verifications_identifier_idx on verifications (identifier);

-- ---------------------------------------------------------------------------
-- Admin roles: a user without a row here cannot use the admin panel.
-- ---------------------------------------------------------------------------
create table if not exists admins (
  user_id    uuid primary key references users (id) on delete cascade,
  role       text not null check (role in ('owner', 'editor')),
  created_by uuid references users (id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Media library (files live in Supabase Storage)
-- ---------------------------------------------------------------------------
create table if not exists media (
  id          uuid primary key default gen_random_uuid(),
  bucket      text not null,
  path        text not null,
  url         text not null,
  filename    text not null,
  mime_type   text not null,
  size_bytes  integer not null check (size_bytes >= 0),
  width       integer check (width > 0),
  height      integer check (height > 0),
  alt         text not null default '',
  uploaded_by uuid references users (id) on delete set null,
  created_at  timestamptz not null default now(),
  unique (bucket, path)
);
create index if not exists media_created_at_idx on media (created_at desc);

-- ---------------------------------------------------------------------------
-- Site-wide settings (single row) and per-page editable copy
-- ---------------------------------------------------------------------------
create table if not exists site_settings (
  id                   smallint primary key default 1 check (id = 1),
  site_name            text not null default 'Wispa Digital',
  logo                 jsonb,
  favicon              jsonb,
  contact_email        text not null default '',
  contact_phone        text,
  address              text,
  social_links         jsonb not null default '[]'::jsonb,
  seo_title            text not null default '',
  seo_description      text not null default '',
  og_image             jsonb,
  announcement_enabled boolean not null default false,
  announcement_text    text,
  announcement_href    text,
  updated_by           uuid references users (id) on delete set null,
  updated_at           timestamptz not null default now()
);
insert into site_settings (id) values (1) on conflict (id) do nothing;

create table if not exists page_content (
  page_key   text primary key check (page_key ~ '^[a-z0-9-]+$'),
  content    jsonb not null default '{}'::jsonb,
  updated_by uuid references users (id) on delete set null,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Content
-- ---------------------------------------------------------------------------
create table if not exists services (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title             text not null,
  icon              text not null default 'sparkles',
  short_description text not null,
  body              jsonb not null default '{"type":"doc","content":[]}'::jsonb,
  deliverables      text[] not null default '{}',
  cover             jsonb,
  seo_title         text,
  seo_description   text,
  sort_order        integer not null default 0,
  is_published      boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index if not exists services_public_idx on services (is_published, sort_order);

create table if not exists case_studies (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title           text not null,
  client_name     text not null,
  summary         text not null,
  cover           jsonb,
  challenge       jsonb not null default '{"type":"doc","content":[]}'::jsonb,
  solution        jsonb not null default '{"type":"doc","content":[]}'::jsonb,
  results         jsonb not null default '{"type":"doc","content":[]}'::jsonb,
  metrics         jsonb not null default '[]'::jsonb,
  gallery         jsonb not null default '[]'::jsonb,
  tags            text[] not null default '{}',
  year            smallint check (year between 1990 and 2100),
  project_url     text,
  is_featured     boolean not null default false,
  sort_order      integer not null default 0,
  is_published    boolean not null default false,
  seo_title       text,
  seo_description text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists case_studies_public_idx on case_studies (is_published, sort_order);
create index if not exists case_studies_tags_idx on case_studies using gin (tags);

create table if not exists team_members (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  role         text not null,
  photo        jsonb,
  bio          text,
  linkedin_url text,
  sort_order   integer not null default 0,
  is_published boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists team_members_public_idx on team_members (is_published, sort_order);

create table if not exists blog_posts (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title           text not null,
  excerpt         text not null,
  cover           jsonb,
  body            jsonb not null default '{"type":"doc","content":[]}'::jsonb,
  author_id       uuid references team_members (id) on delete set null,
  tags            text[] not null default '{}',
  status          text not null default 'draft' check (status in ('draft', 'published')),
  -- A future published_at on a published post means "scheduled".
  published_at    timestamptz,
  reading_minutes smallint not null default 1,
  seo_title       text,
  seo_description text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  check (status = 'draft' or published_at is not null)
);
create index if not exists blog_posts_public_idx on blog_posts (status, published_at desc);
create index if not exists blog_posts_tags_idx on blog_posts using gin (tags);

create table if not exists testimonials (
  id            uuid primary key default gen_random_uuid(),
  quote         text not null,
  author_name   text not null,
  author_role   text,
  company       text,
  avatar        jsonb,
  case_study_id uuid references case_studies (id) on delete set null,
  sort_order    integer not null default 0,
  is_published  boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists testimonials_public_idx on testimonials (is_published, sort_order);

create table if not exists technologies (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  category     text not null check (category in ('frontend', 'backend', 'mobile', 'cloud', 'data', 'design', 'marketing')),
  logo         jsonb,
  description  text,
  sort_order   integer not null default 0,
  is_published boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists technologies_public_idx on technologies (is_published, category, sort_order);

create table if not exists job_openings (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title           text not null,
  department      text not null,
  location        text not null,
  employment_type text not null check (employment_type in ('full-time', 'part-time', 'contract', 'internship')),
  work_mode       text not null check (work_mode in ('remote', 'hybrid', 'on-site')),
  salary_range    text,
  summary         text not null,
  body            jsonb not null default '{"type":"doc","content":[]}'::jsonb,
  closes_at       date,
  is_open         boolean not null default false,
  sort_order      integer not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists job_openings_public_idx on job_openings (is_open, sort_order);

-- ---------------------------------------------------------------------------
-- Inbox
-- ---------------------------------------------------------------------------
create table if not exists job_applications (
  id            uuid primary key default gen_random_uuid(),
  job_id        uuid references job_openings (id) on delete set null,
  job_title     text not null,
  name          text not null,
  email         text not null,
  phone         text,
  portfolio_url text,
  cover_letter  text,
  cv_path       text,
  cv_filename   text,
  status        text not null default 'new' check (status in ('new', 'reviewed')),
  reviewed_by   uuid references users (id) on delete set null,
  reviewed_at   timestamptz,
  ip_hash       text,
  created_at    timestamptz not null default now()
);
create index if not exists job_applications_inbox_idx on job_applications (status, created_at desc);
create index if not exists job_applications_job_idx on job_applications (job_id, created_at desc);
create index if not exists job_applications_rate_idx on job_applications (ip_hash, created_at desc);

create table if not exists contact_enquiries (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  email         text not null,
  service_id    uuid references services (id) on delete set null,
  service_label text,
  message       text not null,
  status        text not null default 'new' check (status in ('new', 'handled')),
  handled_by    uuid references users (id) on delete set null,
  handled_at    timestamptz,
  ip_hash       text,
  user_agent    text,
  created_at    timestamptz not null default now()
);
create index if not exists contact_enquiries_inbox_idx on contact_enquiries (status, created_at desc);
create index if not exists contact_enquiries_rate_idx on contact_enquiries (ip_hash, created_at desc);

-- ---------------------------------------------------------------------------
-- Audit trail of admin mutations
-- ---------------------------------------------------------------------------
create table if not exists activity_log (
  id          bigint generated always as identity primary key,
  actor_id    uuid references users (id) on delete set null,
  actor_email text not null,
  action      text not null,
  entity_type text not null,
  entity_id   text,
  summary     text not null,
  metadata    jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists activity_log_created_idx on activity_log (created_at desc);
create index if not exists activity_log_entity_idx on activity_log (entity_type, created_at desc);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'site_settings', 'page_content', 'services', 'case_studies', 'team_members',
    'blog_posts', 'testimonials', 'technologies', 'job_openings'
  ] loop
    execute format('drop trigger if exists %I on %I', t || '_set_updated_at', t);
    execute format(
      'create trigger %I before update on %I for each row execute function set_updated_at()',
      t || '_set_updated_at', t
    );
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Row level security: on, with no policies (server-only access).
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'users', 'sessions', 'accounts', 'verifications', 'admins', 'media', 'site_settings',
    'page_content', 'services', 'case_studies', 'team_members', 'blog_posts', 'testimonials',
    'technologies', 'job_openings', 'job_applications', 'contact_enquiries', 'activity_log'
  ] loop
    execute format('alter table %I enable row level security', t);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Storage buckets (skipped on plain Postgres without Supabase Storage)
-- ---------------------------------------------------------------------------
do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values (
      'media', 'media', true, 10485760,
      array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif',
            'image/svg+xml', 'image/x-icon', 'image/vnd.microsoft.icon']
    )
    on conflict (id) do nothing;

    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values (
      'private', 'private', false, 5242880,
      array['application/pdf', 'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
    )
    on conflict (id) do nothing;
  end if;
end;
$$;
