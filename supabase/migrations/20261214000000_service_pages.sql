-- Service pages: hero headline and intro, the "What's included" items, related services and the speciality flag.
alter table services
  add column if not exists headline      text    not null default '',
  add column if not exists intro         text    not null default '',
  add column if not exists items         jsonb   not null default '[]'::jsonb,
  add column if not exists related       text[]  not null default '{}',
  add column if not exists is_speciality boolean not null default false;

-- The five departments and the Shopify speciality. Existing slugs are left as they are.
-- DRAFT: Wispa to confirm wording before launch.
insert into services (slug, title, icon, short_description, headline, intro, items, related, is_speciality, sort_order, is_published)
values
  (
    'design', 'Design', 'palette',
    'Social, product, video and AI-assisted creative.',
    'Design that makes a brand *recognisable everywhere.*',
    'Visual systems and creative that make a brand recognisable everywhere it shows up, from a product page to a ten-second story.',
    '[
      {"title": "Social media creative", "text": "Platform-native posts, stories and templates built on one visual system, so a busy feed still looks like you."},
      {"title": "Product imagery and lifestyle scenes", "text": "Product shots and lifestyle scenes that show what you sell in context, ready for the store and for ads."},
      {"title": "Video and motion", "text": "Short-form video, motion graphics and animated product content for social, ads and the website."},
      {"title": "AI-assisted creative", "text": "Image and video workflows that use AI for range and speed, with a designer reviewing every frame for brand and product accuracy."},
      {"title": "Brand and design systems", "text": "Logos, type, colour and components documented so every team and supplier builds the brand the same way."}
    ]'::jsonb,
    '{content,ai,development}', false, 1, true
  ),
  (
    'development', 'Development', 'code',
    'Custom builds and Shopify commerce.',
    'Websites and stores, *built to keep evolving.*',
    'Fast, maintainable websites and stores, built from scratch or on Shopify, with the integrations a real business runs on.',
    '[
      {"title": "Custom Shopify themes", "text": "Online Store 2.0 themes designed around your catalogue, with sections and blocks your team can edit."},
      {"title": "Custom Shopify apps", "text": "Private and public apps, theme app extensions and checkout extensions for the workflows plugins can’t handle."},
      {"title": "Custom websites and web apps", "text": "Fast, accessible sites and web apps built from scratch when a platform would get in the way."},
      {"title": "Integrations and automations", "text": "Connections between your store, ERP, PIM, stock and marketing tools, so data moves without copy and paste."},
      {"title": "Performance and accessibility", "text": "Speed, Core Web Vitals and accessibility work on new and existing builds."}
    ]'::jsonb,
    '{shopify,seo,design}', false, 2, true
  ),
  (
    'content', 'Content', 'megaphone',
    'Copy, campaigns and always-on content.',
    'Words and campaigns that *give people a reason.*',
    'Words and campaigns that give people a reason to choose you, planned as a system so there is always something worth publishing.',
    '[
      {"title": "Website and product copy", "text": "Pages and product descriptions written to be read, searched and acted on."},
      {"title": "Campaign concepts", "text": "Ideas big enough to run across channels and modular enough to produce week after week."},
      {"title": "Content calendars", "text": "A plan for what goes out, where and when, tied to launches, seasons and search demand."},
      {"title": "Email and lifecycle", "text": "Welcome, browse, basket and post-purchase emails that sound like the brand."},
      {"title": "Editorial and blog", "text": "Articles and guides that answer real customer questions and support search."}
    ]'::jsonb,
    '{seo,design,ai}', false, 3, true
  ),
  (
    'seo', 'SEO', 'search',
    'Technical, content and local search.',
    'Search work that *compounds over time.*',
    'Search work that compounds: a site search engines can read, content people are looking for, and local visibility where it matters.',
    '[
      {"title": "Technical SEO audits", "text": "Crawl, index, speed and structured-data checks, with fixes prioritised by impact and effort."},
      {"title": "Site structure and schema", "text": "Navigation, URL and internal-link structure, plus schema so search engines understand every page."},
      {"title": "Content and keyword strategy", "text": "Research into what your customers search for, mapped to the pages that should answer it."},
      {"title": "Local SEO", "text": "Business profiles, location pages and citations for searches close to where you trade."},
      {"title": "Reporting", "text": "Plain-language reporting on rankings, traffic and the work done each month."}
    ]'::jsonb,
    '{content,development}', false, 4, true
  ),
  (
    'ai', 'AI', 'sparkles',
    'Agents, automation and creative AI.',
    'Applied AI, where it *creates real leverage.*',
    'Applied AI where it creates real leverage: assistants with clear behaviour, workflows that remove busywork and governed creative production.',
    '[
      {"title": "Custom agents and copilots", "text": "Assistants for customers or teams with clear behaviour, relevant knowledge and the right level of human control."},
      {"title": "Workflow automation", "text": "Multi-step automations that connect tools, approvals and information, with monitoring for the exceptions."},
      {"title": "Creative AI pipelines", "text": "Governed image and video production that keeps brand and product fidelity at volume."},
      {"title": "Knowledge and RAG systems", "text": "Search and answers over your own documents, with permissions and links back to the source."},
      {"title": "Rapid AI prototypes", "text": "A working prototype, fast enough to test an idea before committing a full budget."}
    ]'::jsonb,
    '{design,content,development}', false, 5, true
  ),
  (
    'shopify', 'Shopify', 'shopping-bag',
    'Custom themes and apps, built as one system.',
    'Custom Shopify themes and apps, *one team, one system.*',
    'Our speciality: custom Online Store 2.0 themes and custom apps, designed and built by one team so the storefront and the engine behind it work as one.',
    '[
      {"title": "Custom Shopify themes", "text": "Online Store 2.0 themes designed around your catalogue, with sections and blocks your team can edit."},
      {"title": "Custom Shopify apps", "text": "Private and public apps, theme app extensions and checkout extensions for the workflows plugins can’t handle."},
      {"title": "Checkout extensions and Shopify Functions", "text": "Custom logic at checkout, from delivery rules to discounts, built on Shopify’s supported extension points."},
      {"title": "ERP, PIM and inventory integrations", "text": "Product, stock and order data kept in step between Shopify and the systems your business runs on."},
      {"title": "Theme rebuilds and migrations", "text": "Moving an older or heavily modified theme onto a clean, documented Online Store 2.0 build."}
    ]'::jsonb,
    '{development,design,seo}', true, 6, true
  )
on conflict (slug) do nothing;
