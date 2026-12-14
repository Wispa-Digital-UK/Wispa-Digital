-- Case-study cards: the kind of engagement ("Ongoing partnership") and an optional animated visual,
-- shown on the case-studies hub and the service pages in place of the cover image.

alter table case_studies
  add column if not exists engagement text,
  add column if not exists art text check (art in ('fis', 'sd', 'isf', 'engine'));

-- The two existing engagements that have a visual drawn for them.
update case_studies set art = 'sd', engagement = coalesce(engagement, 'Brand & digital experience')
where slug = 'sofa-direct-brand-site' and art is null;

update case_studies set art = 'fis', engagement = coalesce(engagement, 'Ongoing partnership')
where slug = 'furniture-instore-commerce' and art is null;
