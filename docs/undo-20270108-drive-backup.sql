-- Takes back supabase/migrations/20270108000000_drive_backup.sql. Not a migration: run it by hand, only after the code
-- from before it is deployed again. Applicants, jobs, departments and CVs all stay, and so does everything in Google
-- Drive. But the portal forgets the connected accounts, HR's folder names, and which file in Drive belongs to whom:
-- connecting again later would copy every CV a second time, into new folders.
-- Run docs/undo-20270109-drive-documents.sql first, if that update has been run.
begin;

drop table drive_runs, drive_files, drive_copies, drive_folders, drive_accounts;
drop index departments_drive_folder_idx;
alter table departments drop column drive_folder;
alter table job_openings drop column drive_folder;

delete from schema_migrations where name = '20270108000000_drive_backup.sql';
commit;
