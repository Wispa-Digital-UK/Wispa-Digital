-- =============================================================================
-- Wispa CMS: schema, RLS, storage, publishing functions
-- =============================================================================
-- Model in one paragraph:
--   * Admins edit the WORKING copy of a page: `pages.title`, `pages.seo` and the
--     rows in `sections`. Nothing in the working copy is readable by the public.
--   * `publish_page()` snapshots the working copy into `pages.published` (visible
--     sections only) and records the full state in `page_revisions`. The public
--     site renders ONLY `pages.published`, so half-finished edits never leak.
--   * Collections (projects, services, team, testimonials, posts) use a
--     `status` column; the public can read rows that are `published` and whose
--     `published_at` has arrived (which gives scheduled publishing for free).
--     Long-form bodies keep a separate autosaved `*_draft` column that anon
--     cannot select.
--   * Every table has RLS. Admin = `profiles.role = 'admin'`, checked by
--     `public.is_admin()`.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Shared helpers
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create type public.app_role as enum ('admin', 'member');
create type public.publish_status as enum ('draft', 'published', 'archived');
create type public.message_status as enum ('new', 'read', 'archived', 'spam');

-- -----------------------------------------------------------------------------
-- Profiles (one per auth user) and the admin check
-- -----------------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text,
  full_name   text,
  avatar_url  text,
  role        public.app_role not null default 'member',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- SECURITY DEFINER so policies can call it without recursing into profiles' RLS.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

-- New sign-ups get a 'member' profile. Promote to admin with:
--   update public.profiles set role = 'admin' where email = 'you@example.com';
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- Pages and sections
-- -----------------------------------------------------------------------------
create table public.pages (
  id                       uuid primary key default gen_random_uuid(),
  slug                     text not null unique
                           check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title                    text not null check (char_length(title) between 1 and 200),
  -- Working SEO: { title, description, og_image, no_index }
  seo                      jsonb not null default '{}'::jsonb
                           check (jsonb_typeof(seo) = 'object'),
  status                   public.publish_status not null default 'draft',
  -- Live snapshot: { title, seo, sections: [{ id, type, content }] }
  published                jsonb,
  published_at             timestamptz,
  has_unpublished_changes  boolean not null default true,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now()
);

create table public.sections (
  id          uuid primary key default gen_random_uuid(),
  page_id     uuid not null references public.pages (id) on delete cascade,
  -- Key into the section registry in src/lib/cms/sections (e.g. 'hero', 'faq').
  type        text not null check (type ~ '^[a-z][a-z0-9_]*$'),
  label       text,                                   -- admin-facing name
  content     jsonb not null default '{}'::jsonb
              check (jsonb_typeof(content) = 'object'),
  position    integer not null default 0,
  is_visible  boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index sections_page_position_idx on public.sections (page_id, position);

create table public.page_revisions (
  id            uuid primary key default gen_random_uuid(),
  page_id       uuid not null references public.pages (id) on delete cascade,
  -- Full working state at publish time, hidden sections included.
  snapshot      jsonb not null,
  published_by  uuid references auth.users (id) on delete set null,
  created_at    timestamptz not null default now()
);
create index page_revisions_page_idx on public.page_revisions (page_id, created_at desc);

-- Mark a page dirty when its title/SEO change...
create or replace function public.pages_mark_dirty()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.title is distinct from old.title or new.seo is distinct from old.seo then
    new.has_unpublished_changes := true;
  end if;
  return new;
end;
$$;

create trigger pages_mark_dirty
  before update on public.pages
  for each row execute function public.pages_mark_dirty();

-- ...or when any of its sections change.
create or replace function public.sections_mark_page_dirty()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.pages
     set has_unpublished_changes = true
   where id in (
     select (case when tg_op = 'DELETE' then old.page_id else new.page_id end)
     union
     select (case when tg_op = 'UPDATE' then old.page_id end)
   );
  return null;
end;
$$;

create trigger sections_mark_page_dirty
  after insert or update or delete on public.sections
  for each row execute function public.sections_mark_page_dirty();

-- Reorder in one statement: pass section ids in their new order.
create or replace function public.reorder_sections(p_page_id uuid, p_ids uuid[])
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.sections s
     set position = o.ord - 1
    from unnest(p_ids) with ordinality as o (id, ord)
   where s.id = o.id
     and s.page_id = p_page_id;
$$;

-- Publish the working copy. SECURITY INVOKER: RLS still applies, plus an
-- explicit admin check so a misconfigured policy can't silently allow it.
create or replace function public.publish_page(p_page_id uuid)
returns timestamptz
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_now      timestamptz := now();
  v_full     jsonb;
  v_public   jsonb;
begin
  if not public.is_admin() then
    raise exception 'Only admins can publish' using errcode = '42501';
  end if;

  perform 1 from public.pages where id = p_page_id for update;
  if not found then
    raise exception 'Page % not found', p_page_id using errcode = 'P0002';
  end if;

  select jsonb_build_object(
           'title', p.title,
           'seo', p.seo,
           'sections', coalesce((
             select jsonb_agg(jsonb_build_object(
                      'id', s.id, 'type', s.type, 'label', s.label,
                      'content', s.content, 'is_visible', s.is_visible)
                    order by s.position, s.created_at)
               from public.sections s
              where s.page_id = p.id), '[]'::jsonb))
    into v_full
    from public.pages p
   where p.id = p_page_id;

  -- What the public sees: visible sections only, no admin-only fields.
  v_public := jsonb_build_object(
    'title', v_full -> 'title',
    'seo', v_full -> 'seo',
    'sections', coalesce((
      select jsonb_agg(jsonb_build_object('id', e -> 'id', 'type', e -> 'type', 'content', e -> 'content')
                       order by ord)
        from jsonb_array_elements(v_full -> 'sections') with ordinality as t (e, ord)
       where (e ->> 'is_visible')::boolean), '[]'::jsonb));

  insert into public.page_revisions (page_id, snapshot, published_by)
  values (p_page_id, v_full, auth.uid());

  update public.pages
     set published = v_public,
         published_at = v_now,
         status = 'published',
         has_unpublished_changes = false
   where id = p_page_id;

  return v_now;
end;
$$;

-- Load a revision back into the working copy (does not publish it).
create or replace function public.restore_page_revision(p_revision_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_rev public.page_revisions%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Only admins can restore revisions' using errcode = '42501';
  end if;

  select * into v_rev from public.page_revisions where id = p_revision_id;
  if not found then
    raise exception 'Revision % not found', p_revision_id using errcode = 'P0002';
  end if;

  delete from public.sections where page_id = v_rev.page_id;

  insert into public.sections (id, page_id, type, label, content, position, is_visible)
  select (e ->> 'id')::uuid, v_rev.page_id, e ->> 'type', e ->> 'label',
         coalesce(e -> 'content', '{}'::jsonb), (ord - 1)::int,
         coalesce((e ->> 'is_visible')::boolean, true)
    from jsonb_array_elements(v_rev.snapshot -> 'sections') with ordinality as t (e, ord);

  update public.pages
     set title = v_rev.snapshot ->> 'title',
         seo = coalesce(v_rev.snapshot -> 'seo', '{}'::jsonb),
         has_unpublished_changes = true
   where id = v_rev.page_id;
end;
$$;

-- -----------------------------------------------------------------------------
-- Collections
-- -----------------------------------------------------------------------------
create table public.projects (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title         text not null check (char_length(title) between 1 and 300),
  client        text,
  category      text,                                  -- e.g. 'Brand & digital experience'
  summary       text,
  cover_image   jsonb,                                 -- { path, alt, width, height }
  gallery       jsonb not null default '[]'::jsonb check (jsonb_typeof(gallery) = 'array'),
  tags          text[] not null default '{}',
  cta_label     text,
  body          jsonb,                                 -- published Tiptap JSON
  body_draft    jsonb,                                 -- autosaved Tiptap JSON
  meta          jsonb not null default '{}'::jsonb,    -- per-project extras (e.g. art variant)
  seo           jsonb not null default '{}'::jsonb,
  is_featured   boolean not null default false,
  position      integer not null default 0,
  status        public.publish_status not null default 'draft',
  published_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table public.services (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title         text not null check (char_length(title) between 1 and 200),
  kicker        text,                                  -- e.g. 'Clarity'
  summary       text,
  features      text[] not null default '{}',
  icon          text,                                  -- lucide icon name
  image         jsonb,
  body          jsonb,
  body_draft    jsonb,
  seo           jsonb not null default '{}'::jsonb,
  position      integer not null default 0,
  status        public.publish_status not null default 'draft',
  published_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table public.team (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (char_length(name) between 1 and 200),
  role          text,
  bio           text,
  photo         jsonb,
  socials       jsonb not null default '{}'::jsonb,    -- { linkedin, x, website, ... }
  position      integer not null default 0,
  status        public.publish_status not null default 'draft',
  published_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table public.testimonials (
  id            uuid primary key default gen_random_uuid(),
  quote         text not null check (char_length(quote) between 1 and 2000),
  author        text not null,
  author_role   text,
  company       text,
  avatar        jsonb,
  rating        smallint check (rating between 1 and 5),
  project_id    uuid references public.projects (id) on delete set null,
  position      integer not null default 0,
  status        public.publish_status not null default 'draft',
  published_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table public.posts (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title         text not null check (char_length(title) between 1 and 300),
  excerpt       text,
  cover_image   jsonb,
  content       jsonb,                                 -- published Tiptap JSON
  draft         jsonb,                                 -- autosaved Tiptap JSON
  author_id     uuid references public.profiles (id) on delete set null,
  tags          text[] not null default '{}',
  reading_time  integer,                               -- minutes, computed on publish
  seo           jsonb not null default '{}'::jsonb,
  status        public.publish_status not null default 'draft',
  published_at  timestamptz,                           -- future date = scheduled
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index posts_published_idx on public.posts (status, published_at desc);

-- -----------------------------------------------------------------------------
-- Contact form submissions
-- -----------------------------------------------------------------------------
create table public.messages (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (char_length(name) between 1 and 200),
  email        text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 320),
  company      text check (char_length(company) <= 200),
  phone        text check (char_length(phone) <= 50),
  subject      text check (char_length(subject) <= 300),
  body         text not null check (char_length(body) between 1 and 10000),
  budget       text check (char_length(budget) <= 100),
  source_path  text check (char_length(source_path) <= 500),
  status       public.message_status not null default 'new',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index messages_status_idx on public.messages (status, created_at desc);

-- -----------------------------------------------------------------------------
-- Media library (files live in the 'media' storage bucket)
-- -----------------------------------------------------------------------------
create table public.media (
  id           uuid primary key default gen_random_uuid(),
  bucket       text not null default 'media',
  path         text not null unique,                   -- object path inside the bucket
  file_name    text not null,
  mime_type    text not null,
  size_bytes   bigint not null check (size_bytes >= 0),
  width        integer,
  height       integer,
  alt          text,
  caption      text,
  folder       text not null default '',
  uploaded_by  uuid references auth.users (id) on delete set null default auth.uid(),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index media_created_idx on public.media (created_at desc);

-- -----------------------------------------------------------------------------
-- Site-wide settings (navigation, footer, socials, SEO defaults, ...)
-- -----------------------------------------------------------------------------
create table public.site_settings (
  key         text primary key check (key ~ '^[a-z][a-z0-9_]*$'),
  value       jsonb not null default '{}'::jsonb,
  is_public   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Analytics: privacy-friendly daily page-view counter (no IPs, no cookies)
-- -----------------------------------------------------------------------------
create table public.page_view_daily (
  day    date not null,
  path   text not null check (char_length(path) <= 300),
  views  integer not null default 0,
  primary key (day, path)
);

create or replace function public.track_page_view(p_path text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_path is null or left(p_path, 1) <> '/' or char_length(p_path) > 300
     or p_path like '/admin%' then
    return;
  end if;
  insert into public.page_view_daily (day, path, views)
  values (current_date, p_path, 1)
  on conflict (day, path) do update set views = public.page_view_daily.views + 1;
end;
$$;

-- -----------------------------------------------------------------------------
-- Activity log (feeds "Recent activity" on the dashboard)
-- -----------------------------------------------------------------------------
create table public.activity_log (
  id          bigint generated always as identity primary key,
  actor_id    uuid references auth.users (id) on delete set null,
  action      text not null,                 -- created | updated | deleted | published
  entity      text not null,                 -- table name
  entity_id   text,
  summary     text,
  created_at  timestamptz not null default now()
);
create index activity_log_created_idx on public.activity_log (created_at desc);

create or replace function public.log_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row      jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  v_action   text  := case tg_op when 'INSERT' then 'created' when 'UPDATE' then 'updated' else 'deleted' end;
  v_actor    uuid  := auth.uid();
  v_id       text  := coalesce(v_row ->> 'id', v_row ->> 'key');
  v_summary  text  := coalesce(v_row ->> 'title', v_row ->> 'name', v_row ->> 'file_name',
                               v_row ->> 'author', v_row ->> 'key', v_row ->> 'slug');
begin
  if tg_table_name = 'pages' and tg_op = 'UPDATE' then
    if (to_jsonb(old) ->> 'published_at') is distinct from (v_row ->> 'published_at') then
      v_action := 'published';
    end if;
  end if;

  -- Collapse autosave bursts: one 'updated' entry per actor+entity per 10 minutes.
  if v_action = 'updated' then
    update public.activity_log
       set created_at = now(), summary = v_summary
     where id = (
       select id from public.activity_log
        where entity = tg_table_name and entity_id = v_id and action = 'updated'
          and actor_id is not distinct from v_actor
          and created_at > now() - interval '10 minutes'
        order by created_at desc limit 1);
    if found then
      return null;
    end if;
  end if;

  insert into public.activity_log (actor_id, action, entity, entity_id, summary)
  values (v_actor, v_action, tg_table_name, v_id, left(v_summary, 300));
  return null;
end;
$$;

-- -----------------------------------------------------------------------------
-- updated_at + activity triggers
-- -----------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array['profiles', 'pages', 'sections', 'projects', 'services', 'team',
                           'testimonials', 'posts', 'messages', 'media', 'site_settings']
  loop
    execute format(
      'create trigger set_updated_at before update on public.%I
         for each row execute function public.set_updated_at()', t);
  end loop;

  foreach t in array array['pages', 'projects', 'services', 'team', 'testimonials',
                           'posts', 'media', 'site_settings']
  loop
    execute format(
      'create trigger log_activity after insert or update or delete on public.%I
         for each row execute function public.log_activity()', t);
  end loop;
end;
$$;

-- Messages: only log arrivals, not inbox triage.
create trigger log_activity after insert on public.messages
  for each row execute function public.log_activity();

-- =============================================================================
-- Privileges. RLS decides which ROWS; grants decide which COLUMNS and verbs.
-- =============================================================================
revoke all on all tables in schema public from anon, authenticated;

-- Authenticated users get full verbs; RLS limits non-admins to almost nothing.
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke update on public.profiles from authenticated;
grant update (full_name, avatar_url) on public.profiles to authenticated;   -- never `role`
revoke insert, update, delete on public.activity_log, public.page_view_daily from authenticated;

-- Anonymous visitors: public columns only (drafts and working copies excluded).
grant select (id, slug, status, published, published_at) on public.pages to anon;
grant select (id, slug, title, client, category, summary, cover_image, gallery, tags, cta_label,
              body, meta, seo, is_featured, position, status, published_at)
  on public.projects to anon;
grant select (id, slug, title, kicker, summary, features, icon, image, body, seo,
              position, status, published_at)
  on public.services to anon;
grant select (id, name, role, bio, photo, socials, position, status, published_at)
  on public.team to anon;
grant select (id, quote, author, author_role, company, avatar, rating, project_id,
              position, status, published_at)
  on public.testimonials to anon;
grant select (id, slug, title, excerpt, cover_image, content, author_id, tags, reading_time,
              seo, status, published_at)
  on public.posts to anon;
grant select (key, value, is_public) on public.site_settings to anon;
grant insert (name, email, company, phone, subject, body, budget, source_path)
  on public.messages to anon;

-- Functions: lock down, then open what each role needs.
revoke execute on function public.publish_page(uuid), public.restore_page_revision(uuid),
  public.reorder_sections(uuid, uuid[]) from public, anon;
grant execute on function public.publish_page(uuid), public.restore_page_revision(uuid),
  public.reorder_sections(uuid, uuid[]) to authenticated;
revoke execute on function public.track_page_view(text) from public;
grant execute on function public.track_page_view(text) to anon, authenticated;
revoke execute on function public.handle_new_user(), public.log_activity() from public, anon, authenticated;

-- =============================================================================
-- Row Level Security
-- =============================================================================
alter table public.profiles        enable row level security;
alter table public.pages           enable row level security;
alter table public.sections        enable row level security;
alter table public.page_revisions  enable row level security;
alter table public.projects        enable row level security;
alter table public.services        enable row level security;
alter table public.team            enable row level security;
alter table public.testimonials    enable row level security;
alter table public.posts           enable row level security;
alter table public.messages        enable row level security;
alter table public.media           enable row level security;
alter table public.site_settings   enable row level security;
alter table public.page_view_daily enable row level security;
alter table public.activity_log    enable row level security;

-- Profiles
create policy "profiles: read own or admin" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy "profiles: update own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Admin-only tables: full access for admins, nothing for anyone else.
do $$
declare
  t text;
begin
  foreach t in array array['pages', 'sections', 'page_revisions', 'projects', 'services',
                           'team', 'testimonials', 'posts', 'messages', 'media',
                           'site_settings']
  loop
    execute format(
      'create policy "%1$s: admin full access" on public.%1$I
         for all to authenticated
         using ((select public.is_admin())) with check ((select public.is_admin()))', t);
  end loop;
end;
$$;

create policy "page_view_daily: admin read" on public.page_view_daily
  for select to authenticated using ((select public.is_admin()));
create policy "activity_log: admin read" on public.activity_log
  for select to authenticated using ((select public.is_admin()));

-- Public reads
create policy "pages: public read published" on public.pages
  for select to anon, authenticated
  using (status = 'published' and published is not null);

do $$
declare
  t text;
begin
  foreach t in array array['projects', 'services', 'team', 'testimonials', 'posts']
  loop
    execute format(
      'create policy "%1$s: public read published" on public.%1$I
         for select to anon, authenticated
         using (status = ''published'' and (published_at is null or published_at <= now()))', t);
  end loop;
end;
$$;

create policy "site_settings: public read" on public.site_settings
  for select to anon, authenticated using (is_public);

-- Public contact form
create policy "messages: anyone can submit" on public.messages
  for insert to anon, authenticated
  with check (status = 'new');

-- =============================================================================
-- Storage: public-read 'media' bucket, admin-only writes
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 10485760,
        array['image/png', 'image/jpeg', 'image/webp', 'image/avif', 'image/gif',
              'image/svg+xml', 'video/mp4', 'application/pdf'])
on conflict (id) do nothing;

create policy "media bucket: admin read" on storage.objects
  for select to authenticated
  using (bucket_id = 'media' and (select public.is_admin()));
create policy "media bucket: admin insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and (select public.is_admin()));
create policy "media bucket: admin update" on storage.objects
  for update to authenticated
  using (bucket_id = 'media' and (select public.is_admin()))
  with check (bucket_id = 'media' and (select public.is_admin()));
create policy "media bucket: admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and (select public.is_admin()));

-- =============================================================================
-- Seed: the five pages and default settings. Section content is seeded from
-- src/lib/content.ts by scripts/seed-content.ts (Module 4), so the live site
-- renders exactly as it does today.
-- =============================================================================
insert into public.pages (slug, title, seo) values
  ('home',      'Home',      '{"title": "Wispa Digital — Strategy, design, technology and AI", "description": "Wispa Digital unites strategy, brand, digital products, engineering, growth and applied AI into one senior team."}'),
  ('about',     'About',     '{}'),
  ('services',  'Services',  '{}'),
  ('portfolio', 'Portfolio', '{}'),
  ('contact',   'Contact',   '{}')
on conflict (slug) do nothing;

insert into public.site_settings (key, value, is_public) values
  ('general',    '{"site_name": "Wispa Digital", "tagline": "Strategy, design, technology and AI", "contact_email": null}', true),
  ('navigation', '{"items": []}', true),
  ('footer',     '{"columns": [], "legal": ""}', true),
  ('social',     '{}', true),
  ('seo',        '{"title_template": "%s — Wispa Digital", "default_og_image": null}', true),
  ('notifications', '{"message_email": null}', false)
on conflict (key) do nothing;
