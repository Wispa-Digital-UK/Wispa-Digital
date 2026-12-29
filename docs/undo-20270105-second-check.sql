-- Takes back supabase/migrations/20270105000000_second_check.sql. Not a migration: run it by hand, only after the old
-- code is deployed again. It loses the second check's numbers, which the worker can work out again. Applicants, their
-- CVs, scores and decisions stay. Applications made with "Suggest for this job" are ordinary ones, and stay too.
begin;

drop table cv_job_matches, cv_skill_counts;
alter table cv_screening_worker drop column match_version, drop column match_key;

delete from schema_migrations where name = '20270105000000_second_check.sql';
commit;
