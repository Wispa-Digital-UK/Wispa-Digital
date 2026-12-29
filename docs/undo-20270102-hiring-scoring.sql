-- Takes back supabase/migrations/20270102000000_hiring_scoring.sql. Not a migration: run it by hand, only after the
-- old code is deployed again, and after a backup. It loses every scoring setup, new score, correction and decision.
-- Applicants, their CVs and their old scores stay. People on the waitlist go back to New; the Email source becomes Other;
-- jobs paid in another currency lose their figures, as the old code would show them in pounds a year.
begin;

update job_applications set status = 'new' where status = 'waitlist';
update job_applications set rejected_from = 'new' where rejected_from = 'waitlist';
update job_applications set source = 'other' where source = 'email';
update job_openings set salary_min = null, salary_max = null where salary_currency <> 'GBP' or salary_period <> 'year';

alter table job_applications drop constraint job_applications_status_check;
alter table job_applications add constraint job_applications_status_check check (status in ('new', 'shortlisted', 'interviewing', 'selected', 'rejected'));
alter table job_applications drop constraint job_applications_rejected_from_check;
alter table job_applications add constraint job_applications_rejected_from_check check (rejected_from is null or rejected_from in ('new', 'shortlisted', 'interviewing', 'selected'));
alter table job_applications drop constraint job_applications_source_check;
alter table job_applications add constraint job_applications_source_check check (source in ('careers', 'referral', 'linkedin', 'job_board', 'agency', 'direct', 'other'));
alter table job_openings drop column salary_currency, drop column salary_period;

drop table application_decisions, cv_fact_corrections;
drop function keep_history();

-- New results go, and each applicant's newest old score is the current one again.
delete from cv_screenings where criteria_id is null;
update cv_screenings r set latest = true
where not exists (select 1 from cv_screenings o where o.application_id = r.application_id and (o.latest or o.created_at > r.created_at));
alter table cv_screenings drop constraint cv_screenings_basis_check;
alter table cv_screenings drop column scoring_id, drop column total, drop column total_high, drop column suggestion, drop column facts_to_check, drop column result;
alter table cv_screenings alter column criteria_id set not null;
delete from cv_screening_tasks where scoring_id is not null;
alter table cv_screening_tasks drop column scoring_id;
drop table job_scoring;

delete from schema_migrations where name = '20270102000000_hiring_scoring.sql';
commit;
