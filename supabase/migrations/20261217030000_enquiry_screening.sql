-- Public enquiries are screened for sales pitches (freelancers, agencies, SEO and link outreach).
-- One that reads like a pitch is filed as spam with the reasons, so the team can move it back if the screen was wrong.
alter table contact_enquiries add column if not exists screen_note text;

-- Real enquiries get an automatic "we've got it" email, logged with the rest.
alter table email_log drop constraint if exists email_log_kind_check;
alter table email_log add constraint email_log_kind_check check (kind in ('reply', 'proposal', 'invoice', 'reminder', 'auto_reply'));
