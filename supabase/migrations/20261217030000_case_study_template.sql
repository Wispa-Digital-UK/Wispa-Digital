-- The case study page template: a hero film with its figure label and caption, the facts beside it,
-- the call to action's wording, and the page's chapters (typed blocks the admin adds, orders and fills in).
-- Every column is optional, so existing case studies keep rendering as they are until someone fills them in.

alter table case_studies
  add column if not exists hero_video   jsonb,
  add column if not exists hero_figure  text,
  add column if not exists hero_caption text,
  add column if not exists cta_label    text,
  add column if not exists facts        jsonb not null default '[]'::jsonb,
  add column if not exists sections     jsonb not null default '[]'::jsonb;
