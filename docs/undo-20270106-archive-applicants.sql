-- Takes back supabase/migrations/20270106000000_archive_applicants.sql. Not a migration: run it by hand, only after the
-- old code is deployed again. Applicants, CVs, scores, notes and interviews all stay. It loses who is archived, so
-- everyone archived is back on the normal lists. The activity log still says who was archived, by whom and when.
begin;

drop index job_applications_archived_idx;
alter table job_applications drop column archived_by, drop column archived_at;

delete from schema_migrations where name = '20270106000000_archive_applicants.sql';
commit;
