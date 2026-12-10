-- SEO Hub: canonical address, robots.txt controls, redirects, structured data and a 404 log.

-- ---------------------------------------------------------------------------
-- Site-wide SEO
-- ---------------------------------------------------------------------------
alter table site_settings
  add column if not exists canonical_url   text,
  add column if not exists robots_block_ai boolean not null default false,
  add column if not exists robots_disallow text[] not null default '{}';

-- ---------------------------------------------------------------------------
-- Redirects: checked only for addresses no page answers, so they cost real pages nothing.
-- ---------------------------------------------------------------------------
create table if not exists seo_redirects (
  id          uuid primary key default gen_random_uuid(),
  source_path text not null unique check (source_path ~ '^/'),
  destination text not null,
  status_code smallint not null default 308 check (status_code in (307, 308)),
  is_enabled  boolean not null default true,
  hits        integer not null default 0,
  last_hit_at timestamptz,
  note        text,
  created_by  uuid references users (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Structured data (JSON-LD). `data` holds the form; the JSON-LD is built when the page renders.
-- ---------------------------------------------------------------------------
create table if not exists seo_schemas (
  id         uuid primary key default gen_random_uuid(),
  type       text not null check (type in ('Organization', 'LocalBusiness', 'FAQPage', 'Service')),
  name       text not null,
  target     text not null default 'site' check (target ~ '^(site|page:[a-z0-9-]+)$'),
  data       jsonb not null default '{}'::jsonb,
  is_enabled boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists seo_schemas_target_idx on seo_schemas (target, sort_order);

-- ---------------------------------------------------------------------------
-- Addresses visitors asked for that don't exist, so they can be redirected.
-- ---------------------------------------------------------------------------
create table if not exists seo_not_found (
  path          text primary key check (char_length(path) <= 300),
  hits          integer not null default 1,
  last_referrer text,
  first_seen    timestamptz not null default now(),
  last_seen     timestamptz not null default now()
);
create index if not exists seo_not_found_last_seen_idx on seo_not_found (last_seen);

do $$
declare
  t text;
begin
  foreach t in array array['seo_redirects', 'seo_schemas'] loop
    execute format('drop trigger if exists %I on %I', t || '_set_updated_at', t);
    execute format(
      'create trigger %I before update on %I for each row execute function set_updated_at()',
      t || '_set_updated_at', t
    );
  end loop;
  foreach t in array array['seo_redirects', 'seo_schemas', 'seo_not_found'] loop
    execute format('alter table %I enable row level security', t);
  end loop;
end;
$$;
