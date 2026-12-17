-- The quote request now uses the contact form, so "What do you need?" stays in service_label
-- and the card picked above the form gets its own column.
alter table contact_enquiries add column if not exists starting_point text;

-- Files a visitor attaches to an enquiry or quote request (a brief, a spec, screenshots).
-- They live in the private bucket under enquiries/<uuid>/<file name>.
create table if not exists enquiry_attachments (
  id         uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references contact_enquiries (id) on delete cascade,
  path       text not null unique,
  filename   text not null,
  mime_type  text not null,
  size_bytes integer not null check (size_bytes > 0),
  created_at timestamptz not null default now()
);
create index if not exists enquiry_attachments_enquiry_idx on enquiry_attachments (enquiry_id, created_at);

-- The private bucket held CVs only (PDF and Word, 5 MB). Requirements come as spreadsheets, slides,
-- images and zips too, up to 10 MB; the app still holds CVs to their own types and 5 MB.
do $$
begin
  if to_regclass('storage.buckets') is not null then
    update storage.buckets
    set file_size_limit = 10485760,
        allowed_mime_types = array[
          'application/pdf', 'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
          'text/plain', 'text/csv', 'image/png', 'image/jpeg', 'image/webp',
          'application/zip', 'application/x-zip-compressed'
        ]
    where id = 'private';
  end if;
end;
$$;
