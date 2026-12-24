-- HR, phase 4: private HR documents. Safe to re-run. Read by the server only.
--
-- Folders nest without a depth limit. Files live in the private bucket under hr/<uuid>/ and are only ever handed out
-- as short-lived signed links after a permission check; nothing here is public. A folder or file can be tied to a
-- department, a job or (files) an applicant. Visibility: hr_only (anyone with HR documents access), admin_only
-- (admins), interviewer_limited (HR, plus the interviewers of the applicant it belongs to).

create table if not exists hr_document_folders (
  id            uuid primary key default gen_random_uuid(),
  parent_id     uuid references hr_document_folders (id) on delete cascade,
  name          text not null check (length(name) between 1 and 80 and name !~ '[/\\]'),
  department_id uuid references departments (id) on delete set null,
  job_id        uuid references job_openings (id) on delete set null,
  visibility    text not null default 'hr_only' check (visibility in ('hr_only', 'admin_only', 'interviewer_limited')),
  created_by    uuid references users (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint hr_document_folders_parent_check check (parent_id is null or parent_id <> id)
);
-- Two folders side by side can't share a name.
create unique index if not exists hr_document_folders_name_key
  on hr_document_folders (coalesce(parent_id, '00000000-0000-0000-0000-000000000000'::uuid), lower(name));
create index if not exists hr_document_folders_parent_idx on hr_document_folders (parent_id);

drop trigger if exists hr_document_folders_set_updated_at on hr_document_folders;
create trigger hr_document_folders_set_updated_at before update on hr_document_folders for each row execute function set_updated_at();
alter table hr_document_folders enable row level security;

create table if not exists hr_documents (
  id             uuid primary key default gen_random_uuid(),
  folder_id      uuid not null references hr_document_folders (id) on delete cascade,
  storage_path   text not null unique check (storage_path like 'hr/%'),
  filename       text not null check (length(filename) between 1 and 200),
  mime_type      text not null,
  size_bytes     bigint not null check (size_bytes > 0),
  application_id uuid references job_applications (id) on delete set null,
  job_id         uuid references job_openings (id) on delete set null,
  tags           text[] not null default '{}',
  visibility     text not null default 'hr_only' check (visibility in ('hr_only', 'admin_only', 'interviewer_limited')),
  uploaded_by    uuid references users (id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint hr_documents_tags_check check (cardinality(tags) <= 12)
);
create index if not exists hr_documents_folder_idx on hr_documents (folder_id, lower(filename));
create index if not exists hr_documents_application_idx on hr_documents (application_id) where application_id is not null;
create index if not exists hr_documents_tags_idx on hr_documents using gin (tags);

drop trigger if exists hr_documents_set_updated_at on hr_documents;
create trigger hr_documents_set_updated_at before update on hr_documents for each row execute function set_updated_at();
alter table hr_documents enable row level security;

-- The starting folders. Empty: no files are made up.
insert into hr_document_folders (name) values
  ('Recruitment'), ('Company Policies'), ('Employment Contracts'), ('Offer Letters'), ('Employee Records'),
  ('Interview Documents'), ('HR Templates'), ('Compliance'), ('Internal HR Files')
on conflict do nothing;
