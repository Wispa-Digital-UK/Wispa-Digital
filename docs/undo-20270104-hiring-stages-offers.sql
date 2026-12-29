-- Takes back supabase/migrations/20270104000000_hiring_stages_offers.sql. Not a migration: run it by hand, only after the
-- old code is deployed again, and after a backup. It loses every offer, time limit, answer about duplicates, recruiter and
-- hiring manager. Applicants, their files and their scores stay. Talent Pool people go back to Rejected; withdrawn
-- people go to Rejected with that as the reason; joined applications are separate again.
begin;

update job_applications set status = 'rejected' where status = 'talent_pool';
update job_applications set status = 'rejected', rejected_at = withdrawn_at, rejected_from = withdrawn_from, rejection_reason = 'They withdrew.' where status = 'withdrawn';

-- A score copied from a joined application goes, and the application's own newest one counts again.
delete from cv_screenings where source_id is not null;
update cv_screenings r set latest = true
where not exists (select 1 from cv_screenings o where o.application_id = r.application_id and (o.latest or o.created_at > r.created_at));
alter table cv_screenings drop column source_id, drop column cv_path, drop column cv_filename;

drop table offers, applicant_matches, hiring_settings;

alter table job_applications drop constraint job_applications_status_check;
alter table job_applications add constraint job_applications_status_check
  check (status in ('new', 'shortlisted', 'waitlist', 'interviewing', 'selected', 'rejected'));
alter table job_applications drop column withdrawn_at, drop column withdrawn_from, drop column keep_until, drop column copied_from,
  drop column late_reminded_at, drop column joined_to, drop column joined_at, drop column cv_hash;
drop index if exists job_applications_email_idx;
alter table job_openings drop column recruiter_id, drop column hiring_manager_id, drop column approval_asked_at, drop column approved_at, drop column approved_by;

-- The decision history keeps its rows, so its wider rule stays: the old code never writes 'back', and history can't be edited.

-- Phone interviews become on-site ones, and a missed one counts as cancelled.
update interviews set meeting_provider = 'in_person', location = 'By phone' where meeting_provider = 'phone';
update interviews set status = 'cancelled' where status = 'no_show';
alter table interviews drop constraint interviews_status_check;
alter table interviews add constraint interviews_status_check check (status in ('scheduled', 'completed', 'cancelled', 'rescheduled'));
alter table interviews drop constraint interviews_meeting_provider_check;
alter table interviews add constraint interviews_meeting_provider_check
  check (meeting_provider in ('google_meet', 'calcom', 'zoom', 'microsoft_teams', 'manual', 'in_person'));
alter table interviews drop constraint interviews_place_check;
alter table interviews add constraint interviews_place_check check (
  (meeting_provider = 'in_person' and location is not null) or (meeting_provider <> 'in_person' and meeting_url is not null)
);
alter table interviews drop column round_reason, drop column feedback_reminded_at;

-- The comment box becomes strengths, where the old screens show it.
update interview_feedback set strengths = coalesce(strengths, comments) where comments is not null;
update interview_feedback set recommendation = case recommendation when 'proceed' then 'hire' when 'reject' then 'no_hire' else recommendation end;
alter table interview_feedback drop constraint interview_feedback_recommendation_check;
alter table interview_feedback add constraint interview_feedback_recommendation_check check (recommendation in ('strong_hire', 'hire', 'consider', 'no_hire'));
alter table interview_feedback drop column technical, drop column communication, drop column role_fit, drop column comments;

delete from hr_email_templates where key in ('waitlist', 'talent_pool', 'withdrawn', 'welcome');
update email_log set template_key = null where template_key in ('waitlist', 'talent_pool', 'withdrawn', 'welcome');
alter table hr_email_templates drop constraint hr_email_templates_key_check;
alter table hr_email_templates add constraint hr_email_templates_key_check
  check (key in ('application_received', 'shortlisted', 'rejection', 'offer', 'interview_invitation', 'interview_rescheduled', 'interview_cancelled', 'interview_reminder'));
alter table email_log drop constraint email_log_template_key_check;
alter table email_log add constraint email_log_template_key_check
  check (template_key is null or template_key in ('application_received', 'shortlisted', 'rejection', 'offer', 'interview_invitation',
    'interview_rescheduled', 'interview_cancelled', 'interview_reminder'));

delete from schema_migrations where name = '20270104000000_hiring_stages_offers.sql';
commit;
