-- The contact form also asks for company, website and timing; "looking for" goes in service_label.
alter table contact_enquiries
  add column if not exists company text,
  add column if not exists website text,
  add column if not exists timing  text;
