-- HR: archiving applicants instead of deleting them. Safe to re-run. Read by the server only.
--
-- Adds two empty columns to applications. Nobody is archived by this, and no applicant, CV, score or note is changed or
-- removed. The code that is live now doesn't know these columns, so this can run before the new code is deployed.

alter table job_applications add column if not exists archived_at timestamptz;
alter table job_applications add column if not exists archived_by uuid references users (id) on delete set null;

-- Most people are never archived, so only those who are take up room here.
create index if not exists job_applications_archived_idx on job_applications (archived_at desc) where archived_at is not null;
