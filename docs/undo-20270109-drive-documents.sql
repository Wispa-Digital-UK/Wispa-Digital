-- Takes back supabase/migrations/20270109000000_drive_documents.sql. Not a migration: run it by hand. The HR documents all
-- stay, and so does everything in Google Drive. But the portal forgets which copy belongs to which document: running the
-- migration again later would copy every document a second time.
begin;

drop table drive_documents;
delete from drive_folders where key ~ '^(documents|private)(:|$)';

delete from schema_migrations where name = '20270109000000_drive_documents.sql';
commit;
