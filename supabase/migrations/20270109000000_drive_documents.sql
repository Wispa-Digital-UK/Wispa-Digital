-- HR: copies of the HR documents in Google Drive. Safe to re-run. Read by the server only.
--
-- Adds one empty table. No document, folder, applicant or CV is changed. The code that is live now doesn't know this
-- table, so this can run before the new code is deployed.

-- One row for each document's copy. It stays when the document is deleted, so the copy in Drive can still be found.
create table if not exists drive_documents (
  id              uuid primary key default gen_random_uuid(),
  document_id     uuid references hr_documents (id) on delete set null,
  -- Which version was copied: a new version has another path.
  storage_path    text not null,
  account_id      uuid not null references drive_accounts (id) on delete restrict,
  folder_key      text not null,
  -- Chosen before the upload, so trying again can never make a second file.
  drive_id        text not null unique,
  file_name       text not null,
  -- The document's name in the portal when the copy got its name, to see when it was renamed.
  source_name     text not null,
  status          text not null default 'uploading' check (status in ('uploading', 'saved', 'missing')),
  size_bytes      bigint,
  saved_at        timestamptz,
  remove_asked_at timestamptz,
  remove_problem  text,
  created_at      timestamptz not null default now()
);
create unique index if not exists drive_documents_one_idx on drive_documents (document_id, storage_path) where status <> 'missing' and document_id is not null;
create index if not exists drive_documents_account_idx on drive_documents (account_id, folder_key);
create index if not exists drive_documents_document_idx on drive_documents (document_id);
alter table drive_documents enable row level security;
