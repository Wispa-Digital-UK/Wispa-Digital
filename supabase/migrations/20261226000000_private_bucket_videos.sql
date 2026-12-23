-- Project files and files a client shares from the portal go up to 50 MB (the Supabase free plan's largest file), and
-- may be MP4, MOV or WebM videos too. Applied by hand on 23 Dec 2026 after approval; this records it, so a new
-- database gets the same bucket. Safe to re-run. The app still holds CVs, enquiry files and message attachments to
-- their own types and sizes.
do $$
begin
  if to_regclass('storage.buckets') is not null then
    update storage.buckets
    set file_size_limit = 52428800,
        allowed_mime_types = array[
          'application/pdf', 'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
          'text/plain', 'text/csv', 'image/png', 'image/jpeg', 'image/webp',
          'application/zip', 'application/x-zip-compressed',
          'video/mp4', 'video/quicktime', 'video/webm'
        ]
    where id = 'private';
  end if;
end;
$$;
