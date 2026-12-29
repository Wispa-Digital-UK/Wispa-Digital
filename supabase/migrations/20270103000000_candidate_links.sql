-- Where an applicant lives and their LinkedIn and GitHub pages, from the application form or put right by HR.
-- Null: not given, so what their CV says is shown. Empty: HR says there is none, whatever the CV says.
-- Only adds empty columns; nothing stored is changed.
alter table job_applications add column if not exists location text check (length(location) <= 120);
alter table job_applications add column if not exists linkedin_url text check (length(linkedin_url) <= 300);
alter table job_applications add column if not exists github_url text check (length(github_url) <= 300);

-- The one hiring table that was made without row-level security. Only the server reads it, as with the others.
alter table application_notes enable row level security;
