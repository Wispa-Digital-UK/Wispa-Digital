# Wispa Digital: architecture

Marketing site + admin CMS for Wispa Digital. Updated after each build phase.

**Status (7 Dec 2026):** the admin panel, database, auth and route protection are built (brief phases 3 and 4, done first at the owner's request). The new public site (phases 1–2) and the final pass (phase 5) are still to do. Until then, the old one-page site is served from `src/app/(website)/`.

**Agency OS (16 Dec 2026):** the admin is growing into an agency operating system in phases. Phase 1 (core foundation) is built: the full sidebar with routing stubs, RBAC with five roles and an editable permission matrix, invites, notifications, the activity log with filters and CSV export, the CRM dashboard, and the Leads pipeline with enquiry → lead → client conversion. Phases 2+ (client records, proposals, invoices, projects, tasks, messages, growth tools) wait for the go-ahead.

---

## 1. Stack

| Concern | Choice |
|---|---|
| Framework | Next.js 16.4 App Router, `cacheComponents: true`, React 19.3, TypeScript strict |
| Styling | Tailwind CSS 4. Admin tokens in `src/app/theme.css`, taken from the site: ink `#04070c`, accent teal `#5ce3df`, light and dark themes (toggle in the top bar, system setting by default) |
| Fonts | Geist (headings) + Inter (body) via `next/font` (`src/lib/fonts.ts`) |
| Database | Supabase Postgres through `pg` (pooled), queries only in `src/services/` and `src/lib/` |
| Validation | Zod 4 on every Server Action input |
| Auth | Better Auth, email + password, **sign-up disabled** |
| Files | Supabase Storage: public `media` bucket, private `private` bucket (CVs) |
| Rich text | Tiptap 3, stored as ProseMirror JSON |

## 2. Folder map

```
docs/architecture.md        this file
scripts/                    migrate.ts, seed.ts, create-admin.ts (+ lib/)
supabase/migrations/        SQL schema (applied in name order)
src/
  proxy.ts                  optimistic cookie check for /admin/* and /login
  app/
    theme.css               Tailwind + design tokens (imported by each root layout)
    (website)/              OLD one-page site, still live until phase 2 replaces it
    (website)/preview/[key] the editor's live preview (admins only, noindex)
    admin/                  root layout (document only); (shell)/ = sidebar + one folder per section
                            (page.tsx, actions.ts); (editor)/pages/[key] = full-screen page editor
    login/                  admin sign-in (own root layout)
    api/auth/[...all]/      Better Auth handler (the only route handler)
  components/               one component per file; a family imported together is a folder + index.ts
    ui/                     admin primitives: Button, LinkButton, Input, Textarea, Select, Checkbox,
                            Switch, FormField, Badge, Modal, Pagination, EmptyState, CmsImage, Logo,
                            card/, table/
    icons/                  Arrow, Star, Signal
    site/                   public-site primitives: Button, ButtonLink, SiteLink, TextLink, Eyebrow,
                            SectionHead, Logo, Roll
    sections/               home sections (deliverables/ holds the Deliverables scenes)
    pages/                  inner-page blocks (DeptStrip, Clients, Disciplines, Hiring, Apply…)
    admin/                  shell, nav, AdminForm, fields/, json-fields/, row-actions/,
                            rich-text-editor/, MediaPicker, MediaLibrary, StatusBadge…
    forms/                  one form per entity + LoginForm; ContentFieldEditor/ContentListEditor
                            render page-builder fields
    page-builder/           PageSections (renders a page's sections), editor/ (the page editor:
                            top bar, section list, settings, live preview frame), preview/ (the
                            canvas inside the preview iframe + the all-sections map)
  config/                   admin-nav, options (enums), site defaults,
                            sections/* (one definition per section type: fields + default copy),
                            pages/* (page templates: allowed sections + starting layout),
                            seed/* (starter content)
  lib/                      env, db, auth, session (DAL), permissions, storage, revalidate,
                            actions (runAction), page-fields, rich-text, rate-limit, validations/*,
                            plus shared helpers: math, canvas, color, device, pointer, scroll,
                            ui-classes, site-button, form-fields, page-content, text, url, images,
                            motion (lazy GSAP loader), idle, interaction, intro,
                            and the canvas art (caseArt, pageArt, shopifyArt, sculpture, flowFields,
                            neuralNetwork)
  models/                   table constants and row → domain mappers
  services/                 all business logic + SQL (server-only)
  types/                    every type and props interface lives here, never in component or lib
                            files: common (ClassNameProps, SelectOption…), ui, site, sections,
                            admin, forms, canvas, models/*, services, validations, pages, config…
  hooks/                    useMediaUpload, useFieldError(s), useAnyError, useFormPending,
                            useSectionReveal, useMotion, useCopyToClipboard, useIsClient
```

**Public-site performance.** GSAP and Lenis are not in the first load. `lib/gsap` is only ever imported
through `loadMotion()` (`lib/motion`), which runs on the visitor's first pointer move, touch, wheel or key.
Section animations go through `useMotion(setup, { scope })`; the setup receives `{ gsap, ScrollTrigger,
splitReveal, … }` and runs in an idle moment or when its section nears the viewport. Until then the
markup shows in its final state. The home loader and both heroes' entrances are CSS keyframes in
`site.css`; an inline script in the website layout sets `html[data-intro=skip]` when the loader shouldn't play.
The hero's WebGL sculpture also loads on first interaction. A handler that animates outside a setup uses
`loadedMotion()` and skips the animation if GSAP isn't in yet.
Inside the editor preview the same script sets `html[data-preview]` (`isPreview()` in `lib/device`), which
turns off `useMotion` setups, Lenis and the custom cursor, so copy can change under them safely.

Data flows one way: `app/` → `services/` → `models/` + `lib/db`. Client components import Server Actions, never services.

## 3. Request flow and security

1. **`src/proxy.ts`** redirects `/admin/*` to `/login?next=…` when there is no Better Auth session cookie, and sends `/login` to `/admin` when there is one. It's an optimistic check only. Its matcher also catches addresses **no route answers** (never real pages, assets or `/api`): for those it asks `/api/seo/resolve` (a cached lookup, 2 s timeout) and returns a real 307/308 if a redirect is saved; otherwise the request falls through to the 404 page and the miss is logged after the response. `/blog/*` is left to the post page, which calls `redirectOrNotFound()` from `generateMetadata`, so crawlers get the real status.
2. **`requireAdmin()`** (`src/lib/session.ts`) is the real gate. It validates the session with Better Auth **and** requires an active row in `admins`. It runs on every admin page and at the start of every Server Action.
3. **Services** call `assertCan(actor, permission)` before every protected read and mutation (`src/lib/permissions.ts`). Pages use `requirePermission()`, buttons check `can(actor, …)`, and the nav hides what a role can't open. A permission is `module:action` (`leads:edit`, `activity:export`); the modules and the actions each one has are in `config/permissions.ts`.
   - **Admin**: everything, always (not editable), including users, integrations and site settings.
   - **Manager**: sales, projects, inbox, content, team, media, growth and analytics, and viewing the activity log.
   - **HR**: careers (applicants, job openings) and the team page.
   - **Editor**: content (pages, services, case studies, blog, testimonials, technologies, FAQs) and media.
   - **SEO**: SEO, newsletter and campaigns.

   The defaults are `defaultGrants`; an admin can change any role's row on the Users page, which saves it to `role_permissions`. `getAdminAccess(userId)` reads role, status and permissions together under `"use cache"` (tags `admin-role:<id>` and `role-permissions`), so a page load doesn't wait on the database; saving a role or the matrix expires the tags. The actor carries its permissions, so `can()` is a set lookup.
   - **Status**: `active`, `invited` (no password yet) or `suspended` (signed out everywhere, can't sign in). Only active admins pass `requireAdmin()` or the login check.
   - **Invites**: `/admin/users` creates the user as invited with a random 32-byte token; only its SHA-256 is stored (`admin_invites`, 7 days). The link is `/login/invite/<token>`, emailed through Resend when `RESEND_API_KEY` is set and otherwise shown to copy. Accepting sets the password, activates the account and sends them to `/login`.
   - There is always at least one active admin: the last one can't be demoted, suspended or removed.
4. **Login** (`src/app/login/actions.ts`):
   - Checks that the email belongs to an admin.
   - Rate-limits attempts per IP and per email (in memory, per server instance).
   - Then signs in through `auth.api.signInEmail`. The `nextCookies` plugin sets the cookie.
5. **RLS** is enabled on every table with no policies, so Supabase's public Data API (anon key) can't read anything. The app connects with the database role, which bypasses RLS.

With Cache Components, reading cookies outside `<Suspense>` is a build error. That's why:
- The admin layout's shell is static.
- The nav and user menu stream inside `<Suspense>`.
- Pages render under `app/admin/(shell)/loading.tsx` (the editor under its own `loading.tsx`).

## 4. Editing → live site

Every admin mutation:

1. Validates input with Zod (`src/lib/validations/*`, `src/lib/page-fields.ts`).
2. Runs in a transaction and writes an `activity_log` row in that same transaction.
3. Calls `revalidateEntity()`, `revalidatePage()` or `revalidateSettings()` (`src/lib/revalidate.ts`). These run `updateTag()` for the cache tags and `revalidatePath()` for the public paths.

Public reads in services use `'use cache'` + `cacheTag(...)` + `cacheLife("max")`, so they're cached until the next save:
- `listPublishedServices`
- `getPageDocument`
- `getSiteSettings`
- and the others like them.

Without an explicit profile they would go stale every 15 minutes. In dev, validation then refills the stale entry in the foreground, the slow database misses the static stage, and the overlay reports "uncached data" on a route that builds fine. A read that falls back to defaults because the database is down sets `cacheLife("default")`, so it tries again in 15 minutes. Open jobs use `days`, so a role drops off the day after its closing date.

Blog reads also refresh every five minutes (`PUBLIC_POSTS_LIFE`), so scheduled posts appear within five minutes of their time. Not the `minutes` profile: a cache revalidating in under five minutes is left out of prerenders and blocks the post page's metadata. Phase 2 pages only need to call these functions.

### Case study page template

Every `/case-studies/[slug]` page is laid out from its own row by `CaseStudyLayout`. The order is: hero (headline,
summary, CTA, hero film beside its figure caption and facts), the optional written story, the case study's
**chapters**, "What we made" (the `scope` list), the next case study and the contact band. Chapters are typed blocks
the admin adds in the case study form (`CaseSectionsField`): numbered points, media + text, gallery, before/after and films.
Each type is defined once in `src/config/case-sections.ts` with the page-builder field builders, so the same spec drives
the editor (`ContentFieldEditor`), the validator (`caseSectionsSchema` in `lib/case-sections`) and the component props.
A chapter with an empty heading continues the one above it (same band, no new number). Bands alternate light/dark on
their own. Stored chapters are read through `readCaseSections`, so a field added later falls back to blank. Missing
media renders as a placeholder sheet of the chosen frame shape. Columns: `hero_video`, `hero_figure`, `hero_caption`,
`cta_label`, `facts`, `sections` (migration `20261217030000_case_study_template.sql`). `npm run db:seed` adds Interior
Shop Fitters as an unpublished example when its slug is free.

### Page builder (Shopify-style editor)

Every public page is a list of **sections**. A section type is defined once in `src/config/sections/*.ts`
with `defineSection` and the field builders `f.text`, `f.textarea`, `f.link`, `f.image`, `f.richtext`,
`f.select` and `f.list` (`fixed: true` when the design needs an exact number of items). The definition
holds its label, icon, default copy and default tone (dark or light), and drives:
- the editor's settings panel (`ContentFieldEditor`),
- the server validator (`parseDocument` in `lib/page-builder`),
- the component's props (`SectionProps<"faq">` → `{ n, content }`).

A **page template** (`src/config/pages/*.ts`) lists the section types that page may use and its starting
layout. The DB row (`page_content.content`) stores a `PageDocument`: `{ sections: [{ id, type, hidden,
tone, settings }], seo }`. `getPageDocument()` (cached, tag per page) resolves it over the defaults, so a
field added later shows its default until someone edits it. `sectionRuns()` numbers visible sections in
order and groups light ones into one `<Light>` band; `PageSections` renders them. Each public page imports
only the section components its template allows, so a page ships no code for sections it can't show.

**Editor** (`/admin/pages/[key]`): section list (drag to reorder, show/hide, add), live preview and settings
panel. The preview is an iframe of `/preview/[key]`; the editor posts every change to it (`wispa:document`)
and it posts clicks back (`wispa:select`), both checked for same origin. Nothing is public until **Save**,
which validates, writes the row, logs activity and revalidates the page. Undo/redo (Ctrl+Z / Ctrl+Shift+Z),
Ctrl+S, an unsaved-changes guard and reset-to-defaults are built in.

### Images and video

Every image field stores an `ImageRef` (`{ src, alt, width, height, mediaId, blur }`) as jsonb, and is picked through the **Media Library picker** (`ImagePicker` / `MediaPicker`). A typed URL is allowed as a fallback. Video fields store a `VideoRef` (library video or YouTube link, title, poster).

Uploads go straight from the browser to Storage, so large files never pass through Next (Vercel's body limit is 4.5 MB):
1. A video is first compressed in the browser (`lib/video-compress.ts`, Mediabunny over WebCodecs, loaded only when a video is picked): files up to 300 MB can be picked and become H.264/AAC MP4 at no more than 1080p, about 6 Mbps at 1080p30 (more for 60 fps), never above the source's bitrate. If the browser can't encode, or the result isn't at least 10% smaller, the original is used. Then a Server Action issues a signed upload URL (images up to 10 MB, stored video up to 15 MB: the free Supabase plan has 1 GB storage and 5 GB egress).
2. The browser PUTs the file to it. For a video it first captures a poster frame in the browser and uploads it as an image.
3. `finalizeMediaUpload` records the `media` row. For a raster image it runs **sharp** (`lib/image-processing.ts`): EXIF rotation, metadata stripped, WebP at quality 82 in widths 640/1024/1600/2048 (never wider than the original), a 16 px blur placeholder for opaque images. The variants go to `uploads/YYYY/MM/<uuid>/<width>.webp` with a one-year cache header and the original is deleted. SVG, GIF and animated images are stored as uploaded. Videos are not touched on the server (no ffmpeg); the browser has already compressed them, and `original_size_bytes` records the size before.

Rendering: `CmsImage` (`lib/image-props.ts`) uses `getImageProps` with `variantLoader`, which picks the right stored width from the URL alone, so there's no image optimiser and no database lookup. `preload` is for the one LCP image only. `CmsVideo` is a plain `<video preload="none">` (or a lazy muted loop in `ambient` mode); YouTube links render a `YouTubeFacade` that loads the player only on click.

Deleting a file that's still in use (including as a video poster) asks for confirmation first.

### SEO Hub (`/admin/seo`)

- **Overview**: health score from `services/seo-audit.ts` (site settings, title/description lengths for live pages and posts, duplicates, broken internal links, logged 404s, image alt text, video posters), each issue linking to its fix, plus the Search Console card (sample data until the API is connected: `lib/search-console.ts`).
- **Search listings**: bulk editor for every page and post (title, description, post address) with length meters and a live Google preview. Changing a live post's address adds a redirect automatically (`recordMove`).
- **Structured data**: JSON-LD entries (Organization, LocalBusiness, FAQPage, Service) for every page or one page, built from forms (`lib/json-ld.ts`), printed by `components/site/StructuredData` from a cached read. Every page also gets a `WebSite` entry; posts keep their automatic `BlogPosting`.
- **Redirects**: 301-style permanent (308) or temporary (307) redirects with hit counts, plus the 404 log (`seo_not_found`, pruned after 90 days, capped at 2,000 rows, referrers kept only if they are web addresses) with one-click "Redirect".
- **Settings**: defaults, title template, share image, canonical address, indexing switch, AI-crawler blocking, extra paths kept out of robots.txt and the sitemap (`lib/robots.ts` builds both the file and the admin preview).

### Team, testimonials and tech stack on the site

The `team`, `testimonials` and `techStack` sections (allowed on every page, added from the page editor) list the published rows of those admin collections. On public pages they are **server components**: the list is read through the cached service and rendered to HTML, and only the small `RevealSection` wrapper is client code, so a page that doesn't use them ships nothing extra. The editor's preview renders in the browser, so it gets all three lists from `PreviewDocument` and uses the `*Preview` wrappers.

## 5. Database

Migrations: `supabase/migrations/*.sql`, applied in name order by `npm run db:migrate` (starting with `20261207000000_init.sql`; `20261212…_media_video_variants` adds video and image variants to `media`; `20261213…_seo_hub` adds `seo_redirects`, `seo_schemas`, `seo_not_found` and the new SEO settings columns; `20261216…_agency_os_core` renames the roles (owner → admin, admin → manager), adds admin status and invites, `role_permissions`, `notifications`, `clients`, `leads`, `lead_notes`, `enquiry_notes` and the new enquiry columns). All ids are uuid except `activity_log.id`, which is a bigint identity.

| Table | Purpose / key columns |
|---|---|
| `users`, `sessions`, `accounts`, `verifications` | Better Auth (snake_case mapping in `src/lib/auth.ts`). The password hash is in `accounts.password` (provider `credential`). |
| `admins` | `user_id` PK → users, `role` (admin/manager/hr/editor/seo), `status` (active/invited/suspended), `invited_at`, `last_login_at`, `created_by` |
| `admin_invites` | `user_id` PK → users, `token_hash` ∪ (SHA-256), `expires_at`, `created_by` |
| `role_permissions` | `role` PK (not admin), `permissions[]`: a saved row of the permission matrix; no row means the defaults |
| `notifications` | `user_id` → users, `type`, `title`, `message`, `link`, `read_at`; rows older than 90 days are pruned when new ones are added |
| `site_settings` | Single row (id = 1): `site_name`, `logo`, `favicon`, `contact_email/phone`, `address`, `social_links`, `seo_title/description`, `og_image`, `announcement_*` |
| `page_content` | `page_key` PK, `content` jsonb, `updated_by` |
| `services` | `slug` ∪, `title`, `icon`, `short_description` (one line for cards and the menu), `headline`, `intro`, `items` jsonb (what's included), `related[]` (slugs), `is_speciality`, `cover`, `seo_*`, `sort_order`, `is_published`. `body` and `deliverables[]` are no longer edited or shown |
| `case_studies` | `slug` ∪, `title`, `client_name`, `summary`, `engagement`, `art` (animated card visual, else the cover), `scope[]` ("What we worked on"), `cover`, `challenge/solution/results` (rich text), `metrics` jsonb, `gallery` jsonb, `tags[]`, `year`, `project_url`, `is_featured`, `sort_order`, `is_published`, `seo_*` |
| `team_members` | `name`, `role`, `photo`, `bio`, `linkedin_url`, `sort_order`, `is_published` |
| `blog_posts` | `slug` ∪, `title`, `excerpt`, `cover`, `body`, `author_id` → team_members, `tags[]`, `status` (draft/published), `published_at` (a future date means scheduled), `reading_minutes`, `seo_*` |
| `testimonials` | `quote`, `author_name/role`, `company`, `avatar`, `case_study_id` → case_studies, `sort_order`, `is_published` |
| `technologies` | `name`, `category`, `logo`, `description`, `sort_order`, `is_published` |
| `job_openings` | `slug` ∪, `title`, `department`, `location`, `employment_type`, `work_mode`, `salary_range`, `summary`, `body`, `requirements[]`, `responsibilities[]`, `nice_to_have[]`, `benefits[]`, `closes_at`, `is_open`, `sort_order` |
| `job_applications` | `job_id` → job_openings (set null) + `job_title` snapshot, applicant fields, `cv_path` (private bucket), `status` (new/reviewed), `reviewed_by/at`, `ip_hash` |
| `contact_enquiries` | `name`, `email`, `phone`, `service_id` → services (set null) + `service_label`, `message`, `source`, `status` (new/in_progress/replied/closed/spam), `status_changed_by/at`, `assigned_to` → users, `lead_id` → leads, `ip_hash` |
| `enquiry_notes`, `lead_notes` | Team notes on an enquiry or lead: `author_id`, `body` |
| `clients` | `name`, `company`, `email`, `phone`, `status` (active/inactive), `health` (good/at_risk/critical), `notes` |
| `leads` | `name`, `email`, `phone`, `company`, `budget` (pounds), `source`, `stage` (new/contacted/proposal_sent/negotiation/won/lost), `priority`, `assigned_to` → users, `next_follow_up`, `details`, `enquiry_id` ∪ → contact_enquiries, `client_id` → clients, `stage_changed_at` |
| `media` | `bucket`, `path`, `url`, `filename`, `mime_type`, `size_bytes`, `width`, `height`, `alt`, `uploaded_by` |
| `activity_log` | `actor_id`, `actor_email`, `action`, `entity_type`, `entity_id`, `summary`, `metadata` |
| `schema_migrations` | Created by `scripts/migrate.ts` to track applied files |

The migration also creates the Storage buckets `media` (public, 10 MB, images) and `private` (5 MB, PDF/DOC/DOCX).

## 6. Setup

1. Create a Supabase project.
2. Copy `.env.example` to `.env.local` and fill it in:
   - `DATABASE_URL`: transaction pooler, port 6543.
   - `DIRECT_URL`: session pooler, port 5432.
   - `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
   - `BETTER_AUTH_SECRET`: 32+ random characters.
   - `BETTER_AUTH_URL` and `NEXT_PUBLIC_SITE_URL`.
   - `IP_HASH_SALT`.
   - `SEED_OWNER_*` (the first admin account).
   - Optional: `RESEND_API_KEY` and `EMAIL_FROM` to email invites.
3. Install and set up the database:
   ```bash
   npm install
   npm run db:migrate     # creates tables + buckets
   npm run db:seed        # admin account, settings defaults, starter content, demo leads and clients (only into empty tables)
   npm run dev            # http://localhost:3000/login
   ```
4. To add or recover an admin from the CLI:
   ```bash
   npm run admin:create -- --email name@example.com --name "Name" --role editor --password "a-long-password"
   ```
   Add `--reset` to overwrite an existing password.

Checks: `npm run lint`, `npm run typecheck`, `npx next build`.

## 7. Admin sections (built)

| Route | What it does |
|---|---|
| `/admin` | Role-aware: hero with what's waiting, inbox chart, stat cards (open leads and pipeline value, won this month, active clients, follow-ups due, then enquiries, applications, live posts, SEO health as room allows), hiring pipeline, recent applicants and enquiries (rows open in place), the last 10 changes, quick actions |
| `/admin/leads` | Sales pipeline: a board with a column per stage (count and value in each header), drag to move, or a paginated list; filters for search, owner, source, priority and date added; four headline numbers; CSV export. `?open=<id>` opens the lead drawer (stage, owner, priority, follow-up, contact, notes, history, Convert to client, delete), built like the applicant drawer. `/admin/leads/new` and `/admin/leads/[id]` hold the full form |
| `/admin/clients` | Clients list with status filter, search and CSV export. Clients come from converting a lead; full records arrive in Phase 2 |
| `/admin/notifications` | Everything the bell shows: mark read or unread, clear read ones. The top bar's bell polls the unread count every minute while the tab is visible |
| `/admin/pages`, `/admin/pages/[key]` | Visual page editor for Home, About, Services, Case studies, Careers and Contact: edit text and images, reorder, hide, add or remove sections, live preview on desktop/tablet/mobile, SEO fields, reset to defaults. |
| `/admin/services` | CRUD, publish toggle, reorder |
| `/admin/work` | Case studies CRUD: cover, gallery, metrics, tags, featured, publish, reorder |
| `/admin/blog` | Posts: draft/published/scheduled, author (team member), cover, rich text body, tags |
| `/admin/team`, `/admin/testimonials`, `/admin/technologies` | CRUD, visibility toggle, reorder |
| `/admin/careers` | Job openings CRUD: about the role, responsibilities / requirements / nice-to-have / benefits lists (`config/careers.ts`), open toggle, closing date |
| `/admin/applications` | Applicant tracking: a board with a column per stage (New, Shortlisted, Interviewing, Selected, Rejected), drag to move, per-stage lists, job filter. `?open=<id>` opens the applicant drawer: stage, 1–5 rating, team notes, CV download (10-minute signed URL), delete. The drawer is always mounted and slides on a CSS transform; links set `?open=` with `history.pushState`, so opening and closing never re-render the page on the server. It shows the applicant from the board's data at once and loads the notes and CV link with `loadApplicantAction` |
| `/admin/seo` | SEO Hub: Overview (health score and fixes, Search Console card), Search listings (bulk title/description/address editor), Structured data (JSON-LD builder), Redirects (with the 404 log), Settings (defaults, canonical address, robots.txt and sitemap control) |
| `/admin/enquiries`, `/admin/enquiries/[id]` | Inbox with status tabs and counts (spam only under its own tab), owner filter, search and CSV export. An enquiry's page has status, owner, team notes, history, reply by email, and Convert to lead (then a link to that lead) |
| `/admin/media` | Upload images (optimised to WebP sizes on upload) and videos (compressed in the browser, with a poster frame), filter by type, search, edit alt text or video title and poster, copy URL, delete (warns if the file is in use) |
| `/admin/settings` | Admins only by default: logo, favicon, contact details, social links, announcement bar |
| `/admin/users` | Users and roles: invite, resend an invite, change roles, suspend or reactivate, reset passwords, remove, and the permission matrix per role (save, discard, reset to defaults) |
| `/admin/activity` | Audit log with filters (record, action, person, date range, search) and CSV export; with `activity:delete`, remove single entries or clear the log (or one type) |
| `/admin/library` | The media library again under System; the same screen and data as `/admin/media` |
| `/admin/analytics`, `proposals`, `invoices`, `projects`, `tasks`, `deliverables`, `faqs`, `hiring-pipeline`, `messages`, `newsletter`, `campaigns`, `integrations` | Placeholders behind their permission: what the module will do, its phase, and where to go meanwhile (`config/roadmap.ts`) |
| `/admin/account` | Change your own password (signs out other devices) |

### Public forms

- **Contact** (`/contact`) saves to `contact_enquiries`.
- **Apply** (`/careers/apply`, static) lists open roles and takes a CV: the browser asks `requestCvUploadAction` for a one-time URL, uploads the file straight to the private bucket, then `submitApplicationAction` saves the application. Both forms have a honeypot, a per-minute limit in memory and an hourly limit per hashed IP in the database.
- **SEO**: the website layout's metadata, `robots.txt` and `sitemap.xml` read the SEO settings and page dates through `"use cache"`, so they stay static until SEO or a page is saved.

### Blog

- **`/blog`** (static) is a page-editor page (`blog` template): hero, the `blogIndex` section and the contact band. The index features the newest post across the top and the rest two to a row, filtered by department (only departments with posts get a filter, matched against post tags); a card shows its cover, or a gridded panel with its department written in outline when it has none. **`/blog/[slug]`** shows one post: a hero with its department, date and reading time (its cover in the hero panel when it has one), the body beside a sticky "On this page" list (its h2s, when there are two or more) and a copy-link button, a link to the department's service page, two related posts (same department first) and the contact band from the Blog page. It prerenders the 20 newest posts at build; older or new ones render on their first visit and are cached from then on. Both refresh when a post is saved, and every five minutes for scheduled posts.
- **`/case-studies`** lists every published case study as cards (the `caseIndex` section), filtered by department: each published service but the speciality, matched against the case study's tags. - **`/case-studies/[slug]`** shows one published case study: a hero with its visual, the engagement facts beside its scope of work (then any metrics, challenge/solution/results and gallery it has), the next case study, and the contact band from the Case studies page. **`/services/[slug]`** shows one service: hero, what's included, the case studies tagged with its name, the process and contact band (both from the Services page in the page editor), related services and previous/next. Published ones prerender at build, new ones render on their first visit; both refresh when the record is saved and are listed in the sitemap. The admin's "View on site" links use `lib/content-paths`.
- **Careers hub** (`/careers`, page builder): hero, `openings` (server reads `listOpenJobs`, sends only card fields to the client grid with department filters; the section's own departments always show, so a filter can be empty), hiring steps and the CV call. **`/careers/[slug]`** is light throughout (`<Light top>`: the nav starts on its light palette from the first paint, before MotionKit loads) and shows one open job with no hero: breadcrumb, title, summary, badges and UK dates at the top, then about the role, its lists, what happens next and share links (LinkedIn, X, copy link), with the application form for that role (`compact`, same two-step CV upload as `/careers/apply`) sticky in the right column; below `lg` the form follows the text and an Apply now button jumps to it. Then up to three related roles (same department first). It prints JobPosting JSON-LD, prerenders open jobs at build, refreshes on save, and is in the sitemap. The slug `apply` is reserved. **`/api/jobs`** and **`/api/jobs/[slug]`** return open jobs as JSON (`PublicJob`); applications go through the Server Actions, not an API route, because a 5 MB CV can't pass the host's 4.5 MB request limit.
- Post bodies are rendered on the server by `components/site/RichText` (no editor code on the page); links keep only http(s), mailto, tel and relative URLs. Each post page carries `BlogPosting` JSON-LD, and every post is in `sitemap.xml`.
- The header nav and the footer's Explore list both come from `nav` in `lib/content.ts` (Blog included).

### Agency OS building blocks

- **Activity**: every mutation calls `logActivity(client, actor, …)` inside its transaction, so a change and its log entry commit together. `listRecordActivity(type, id)` feeds the history timelines on leads and enquiries.
- **Notifications**: `notify(client, recipients, input)` writes rows for everyone with a permission (`{ permission: "enquiries:view" }`) or for named people (`{ userIds }`), minus the actor. New enquiries, new applications and assignments (leads, enquiries) notify today.
- **Drawers**: `?open=<id>` with `useOpenParam`, `SideDrawer` and `DrawerLinks` (links on the same page only push history, so the page never re-renders on the server).
- **CSV**: `lib/csv` quotes cells, guards against spreadsheet formulas, and `exportCsv(permission, name, columns, load)` backs each `/export` route.
- **Toasts**: `useToast()` inside the admin shell; `useRowAction` toasts an action's message or error.
- **Search**: the top bar searches sections and records (leads, clients, enquiries, applicants, posts, case studies, jobs) in one `union all` query, filtered by permission.

## 8. Pending

- **Agency OS Phase 2+** (after approval): client records and contacts, proposals, invoices and payments, then projects, tasks, deliverables, messages, newsletter, campaigns, analytics and integrations.
- **Phase 1:** public design system (`components/ui` additions, `components/layout` header/footer/nav), motion (`motion` package, reduced-motion aware).
- **Phase 2:**
  - Remove `gsap`, `@gsap/react`, `lenis`, `three` and the old components.
- **Phase 5:** accessibility audit, favicon from Site Settings.
- **Later:** website traffic on the dashboard (needs an analytics source), Google Search Console data via its API (needs a service account; the Overview card shows sample data until then).
- **To confirm with Wispa:** every line marked `DRAFT` in `src/config/sections/*` and `src/config/seed/*`, plus the contact details in `src/config/site.ts`.
