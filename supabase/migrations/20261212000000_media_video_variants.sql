-- Media library: videos next to images, and the compressed WebP sizes made from each upload.

alter table media
  add column if not exists kind                text not null default 'image',
  add column if not exists original_size_bytes integer check (original_size_bytes >= 0),
  add column if not exists variants            jsonb not null default '[]'::jsonb,
  add column if not exists blur_data_url       text,
  add column if not exists poster              jsonb,
  add column if not exists duration_seconds    numeric(8, 2) check (duration_seconds >= 0);

do $$
begin
  alter table media add constraint media_kind_check check (kind in ('image', 'video'));
exception when duplicate_object then null;
end;
$$;

create index if not exists media_kind_created_at_idx on media (kind, created_at desc);

-- The bucket now takes MP4/WebM too. 15 MB is the video cap; images are held to 10 MB by the app.
do $$
begin
  if to_regclass('storage.buckets') is not null then
    update storage.buckets
    set file_size_limit = 15728640,
        allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif',
                                   'image/svg+xml', 'image/x-icon', 'image/vnd.microsoft.icon',
                                   'video/mp4', 'video/webm']
    where id = 'media';
  end if;
end;
$$;
