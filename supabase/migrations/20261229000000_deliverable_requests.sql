-- More changes a client asks for on a deliverable after their first answer: while we work on it, or after they
-- approved it (which sends it back to us). Each is a note and, if they like, a file in the private bucket under
-- portal/<client id>/changes/. Approved on 23 Dec 2026. Safe to re-run.
create table if not exists deliverable_requests (
  id uuid primary key default gen_random_uuid(),
  deliverable_id uuid not null references deliverables(id) on delete cascade,
  author_id uuid references users(id) on delete set null,
  note text not null check (length(note) between 1 and 1000),
  file_path text, file_name text, file_size integer,
  created_at timestamptz not null default now()
);
create index if not exists deliverable_requests_deliverable_idx on deliverable_requests (deliverable_id, created_at);
alter table deliverable_requests enable row level security;
