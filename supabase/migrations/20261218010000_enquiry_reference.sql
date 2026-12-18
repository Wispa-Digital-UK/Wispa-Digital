-- Every enquiry gets a reference the sender can quote back (ENQ-2026-0001), shown in the
-- confirmation email and the admin. Existing enquiries are numbered in the order they arrived.
create sequence if not exists enquiry_reference_seq;
alter table contact_enquiries add column if not exists reference text;

update contact_enquiries e
   set reference = 'ENQ-' || to_char(e.created_at, 'YYYY') || '-' || lpad(o.n::text, 4, '0')
  from (select id, row_number() over (order by created_at, id) as n from contact_enquiries) o
 where o.id = e.id and e.reference is null;

select setval('enquiry_reference_seq', greatest(count(*), 1), count(*) > 0) from contact_enquiries;

alter table contact_enquiries
  alter column reference set default ('ENQ-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('enquiry_reference_seq')::text, 4, '0')),
  alter column reference set not null;
create unique index if not exists contact_enquiries_reference_key on contact_enquiries (reference);

-- The team is emailed about each real enquiry, logged with the rest.
alter table email_log drop constraint if exists email_log_kind_check;
alter table email_log add constraint email_log_kind_check
  check (kind in ('reply', 'proposal', 'invoice', 'reminder', 'auto_reply', 'enquiry_alert'));
