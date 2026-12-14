-- Retire the four starter services that the six real departments replace.
-- Only rows still holding starter content are removed, so anything edited in the admin is kept.
-- Their old addresses redirect to the department that now covers them.

insert into seo_redirects (source_path, destination, status_code, note) values
  ('/services/web-development',   '/services/development', 308, 'Starter service replaced by Development'),
  ('/services/ui-ux-design',      '/services/design',      308, 'Starter service replaced by Design'),
  ('/services/mobile-apps',       '/services/development', 308, 'Starter service replaced by Development'),
  ('/services/digital-marketing', '/services/seo',         308, 'Starter service replaced by SEO')
on conflict (source_path) do nothing;

delete from services
where slug in ('web-development', 'ui-ux-design', 'mobile-apps', 'digital-marketing')
  and intro = ''
  and items = '[]'::jsonb;
