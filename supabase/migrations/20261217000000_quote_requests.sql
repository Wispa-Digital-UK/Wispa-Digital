-- The home page's quote request replaces the price cards. It lands in contact_enquiries with
-- source = 'quote'; the tab its starting point was on goes in engagement.
alter table contact_enquiries
  add column if not exists engagement text,
  add column if not exists budget     text;

create index if not exists contact_enquiries_source_idx on contact_enquiries (source, created_at desc);
