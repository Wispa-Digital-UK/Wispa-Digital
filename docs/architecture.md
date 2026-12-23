# Wispa Digital: architecture

Marketing site + admin CMS for Wispa Digital. Updated after each build phase.

**Status (7 Dec 2026):** the admin panel, database, auth and route protection are built (brief phases 3 and 4, done first at the owner's request). The new public site (phases 1–2) and the final pass (phase 5) are still to do. Until then, the old one-page site is served from `src/app/(website)/`.

**Agency OS (16 Dec 2026):** the admin is growing into an agency operating system in phases. Phase 1 (core foundation) is built: the full sidebar with routing stubs, RBAC with five roles and an editable permission matrix, invites, notifications, the activity log with filters and CSV export, the CRM dashboard, and the Leads pipeline with enquiry → lead → client conversion. Phase 2 (money) is built too: client records with contacts and notes, proposals with a public accept/decline link, invoices with payments and reminders, revenue on the dashboard, and Analytics. On 21 Dec the master brief took over the plan: its Phase 1 (sidebar regroup, section tabs, Today's priorities) and Phase 2 (the project workspace, tasks, meetings, project contacts and portal permissions) are built; Phase 3 is built too: Cal.com bookings by webhook into `meetings`, the portal's Meetings page, team alert and deliverable emails, and an email log with retry on Integrations. Phase 4 (polish and QA) is done: error boundaries for the portal and the whole app, a workspace skeleton, mobile and accessibility fixes, the security audit's fixes, and a manual test plan in `docs/qa-test-plan.md`.

**Simplified Agency OS (22 Dec 2026):** a new brief simplifies the admin and the portal around one flow, Enquiry → Lead → Client → Project, with everything after the project inside its workspace. Its Phase 1 is built: **proposals and invoices are retired** (`retiredModules` in `config/permissions.ts`: no role, admin included, is granted them, so every screen, button and service behind them is closed; their tables and code stay, and taking a module off the list brings it back; the portal's `finance` permission is retired the same way in `config/projects.ts`), the global Client messages inbox, the Tasks and Deliverables lists and the money cards are gone, the sidebar is simpler, old addresses redirect (`redirects()` in `next.config.ts`), clients and their health follow their projects, and new portal conversations must be about a project. Phase 2 is built too: the **6-tab workspace** (Overview, Board, Files, Meetings, Inbox, People & log; older `?tab=` names still land on the right tab via `formerProjectTabs`), **1-click Start project** from a client, a lead or an enquiry's lead (`startProject`: the lead is converted when needed, the project opens in planning, shown in the client's portal unless the Start project dialog's **Show in the client portal** switch, on by default, is turned off; a hidden project has a one-click **Show to client** in its header), a **project-scoped Inbox** with the conversation in a side drawer (`&thread=<id>`), older conversations without a project filed from `/admin/messages?show=unassigned`, **team member requests** (the client asks on `/portal/team`, staff approve with the final permissions or turn it down with a reason; approving creates the login, adds a contact and sends the set-password link; `PORTAL_MEMBER_LIMIT` seats per client, logins plus open requests), portal permissions for **meetings** and **documents**, and **automatic progress and status** from milestones (`syncProject`: progress is the share done, the first one done or a task picked up moves planning to in progress, all done completes the project). The page files of proposals and invoices are parked in `src/_legacy/` (outside the build); the public `/proposal/[token]` and `/invoice/[token]` pages are untouched. Phase A/B (portal) is done too: work on a project hidden from the client stays with the team (its conversations, documents and attachments read as not found in the portal, `shownToClient` in `models/portal.ts`, and `notifyClient` with a project tells nobody while it's hidden), the Overview has no money left (a Waiting on you card, milestones in recent activity), Messages can be narrowed to one project with its unread count (`?project=`), and a project page links to its messages. Phase 3 is built too (`services/client-emails.ts`, after each change commits, never failing it, nothing about a hidden project): **message emails** (the team's message emails the client's logins that can read messages, a client's message alerts the team inbox; each side at most once per `MESSAGE_EMAIL_GAP_MINUTES` per conversation, and again at once after that side writes back), **team request emails** (the team inbox on a new request, whoever asked on the decision), **meeting emails** for meetings the team adds by hand (booked, moved, cancelled, and a reminder `MEETING_REMINDER_HOURS` before from `/api/cron/meeting-reminders`, guarded by `CRON_SECRET` and run daily by `vercel.json`; Cal.com emails about its own bookings), and Cal.com's **embedded booker** (`@calcom/embed-react`, `CalBooker`) in place of the framed page. Cal.com is **Cloud** (`CALCOM_BASE_URL=https://cal.com`; the booker script loads from app.cal.com, the API from api.cal.com). With `CALCOM_API_KEY` set, the workspace's **Schedule a meeting** form offers "Book on Cal.com" (a day, then one of the free times Cal.com's `/v2/slots` gives for it, in the browser's time zone, so working hours and notice are already applied) or "Add by hand" (any time and a pasted link); booking (`bookMeetingOnCal`: `POST /v2/bookings` for the main contact, as the team, with the signed project ref), so Cal.com makes the Google Meet link, adds it to the calendar and emails the invite; the event type sets the length, a busy or too-soon time comes back as Cal.com's own reason, and the booking is saved once whether the webhook lands first or after. A pasted link or a past meeting is still added by hand. **Live updates** (`useLiveRefresh`): the admin and portal shells mount `LiveUpdates`, which asks a one-query pulse (`getLivePulse`: unread count, newest notification, and for staff the newest message) every 15 seconds while the tab is in view (every minute in the background, and at once on coming back) and refreshes the page when it changes, waiting while someone types or has a dialog open and refreshing as soon as they leave the field; each notification that arrived since the last look (a client's message for the team, the team's reply for the client, a progress update, a booking…) pops up as a toast with its title and a link once the tab is in view, unless that page is open and will show it (when the person is typing there it is announced too); the tab's title carries the unread count, "(2) Messages" (`useTitleCount`), and the bell's badge pops when it rises; if a deploy went live while the page was open (its Server Actions are gone) it reloads by itself once nobody is typing (`lib/stale-reload.ts`, at most once a minute, otherwise a toast asks for a reload); the admin bell no longer polls on its own. **Deploys**: `deploymentId` is the Vercel deployment id, so a page left open across a deploy reloads instead of calling Server Actions the new build lacks, and the error pages reload once by themselves on that error (`useStaleReload`). Next: QA (Phase 4).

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

1. **`src/proxy.ts`** redirects `/admin/*` to `/login?next=…` when there is no Better Auth session cookie, and sends `/login` to `/admin` when there is one. It does the same for the client portal: `/portal/*` (except `/portal/login`, `/portal/forgot-password` and `/portal/invite/*`) to `/portal/login?next=…`, and `/portal/login` to `/portal`. It's an optimistic check only. Its matcher also catches addresses **no route answers** (never real pages, assets or `/api`): for those it asks `/api/seo/resolve` (a cached lookup, 2 s timeout) and returns a real 307/308 if a redirect is saved; otherwise the request falls through to the 404 page and the miss is logged after the response. `/blog/*` is left to the post page, which calls `redirectOrNotFound()` from `generateMetadata`, so crawlers get the real status.
2. **`requireAdmin()`** (`src/lib/session.ts`) is the real gate. It validates the session with Better Auth **and** requires an active row in `admins`. It runs on every admin page and at the start of every Server Action. A signed-in client (a `portal_users` row, no `admins` row) is sent to `/portal`. Both gates share `getAuthSession()`, one Better Auth read per request.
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
5. **Client portal** (`/portal`): see [Client portal](#client-portal-portal).
6. **RLS** is enabled on every table with no policies, so Supabase's public Data API (anon key) can't read anything. The app connects with the database role, which bypasses RLS.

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

Migrations: `supabase/migrations/*.sql`, applied in name order by `npm run db:migrate` (starting with `20261207000000_init.sql`; `20261212…_media_video_variants` adds video and image variants to `media`; `20261213…_seo_hub` adds `seo_redirects`, `seo_schemas`, `seo_not_found` and the new SEO settings columns; `20261216…_agency_os_core` renames the roles (owner → admin, admin → manager), adds admin status and invites, `role_permissions`, `notifications`, `clients`, `leads`, `lead_notes`, `enquiry_notes` and the new enquiry columns; `20261216010000_agency_os_money` adds `client_contacts`, `client_notes`, `proposals`, `invoices` and `payments`, client website and address, and drops `clients.health`, which is now worked out from invoices; `20261217…_quote_requests` adds `engagement` and `budget` to `contact_enquiries` for the home page's quote request; `20261217010000_enquiry_attachments` adds `contact_enquiries.starting_point`, the `enquiry_attachments` table and widens the private bucket to 10 MB and Office/image/text/zip types; `20261218010000_enquiry_reference` numbers enquiries and adds the `enquiry_alert` email kind; `20261218020000_client_portal` adds `portal_users`, `projects`, `deliverables` and `activity_log.actor_type`; `20261218030000_portal_invites` adds the `invited` portal status, `portal_users.invited_at` and `portal_invites`; `20261221…_client_portal_phase_b` adds deliverable files and answers, `project_milestones`, `project_members`, `client_documents`, `message_threads`, `messages`, `message_attachments`, `message_reads` and `portal_users.phone`/`job_title`); `20261222…_project_workspace` adds `tasks`, `meetings`, `project_contacts`, `portal_users.permissions`, `project_id` on `invoices`, `proposals` and `email_log`, `activity_log.project_id`, `deliverables.version` and the `digest` email kind); `20261223…_meetings_email` adds `meetings.attendee_name`/`attendee_email`, `email_log.html`, `reply_to`, `attempts` and `last_attempt_at`, and the `meeting`, `deliverable` and `team_alert` email kinds; `20261224…_team_requests` adds `team_member_requests` and the `meetings` and `documents` portal permissions, given to every existing login; `20261225…_phase3_emails` adds the `message`, `team_request` and `meeting_reminder` email kinds, `message_threads.client_emailed_at`/`team_emailed_at` and `meetings.reminder_sent_at`; `20261226…_private_bucket_videos` raises the private bucket to 50 MB and adds MP4, MOV and WebM, as applied by hand on 23 Dec; `20261227…_milestone_details` adds `project_milestones.description`, up to 1000 characters). All ids are uuid except `activity_log.id`, which is a bigint identity.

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
| `contact_enquiries` | `reference` ∪ (ENQ-2026-0001, year + a sequence), `name`, `email`, `phone`, `service_id` → services (set null) + `service_label`, `message`, `source` (contact_form/quote), `starting_point` + `engagement` + `budget` (quote requests), `status` (new/in_progress/replied/closed/spam), `status_changed_by/at`, `assigned_to` → users, `lead_id` → leads, `screen_note` (why it was filed as a sales pitch), `ip_hash` |
| `enquiry_notes`, `lead_notes` | Team notes on an enquiry or lead: `author_id`, `body` |
| `enquiry_attachments` | Files sent with an enquiry: `enquiry_id` → contact_enquiries (cascade), `path` (private bucket, `enquiries/<uuid>/<name>`), `filename`, `mime_type`, `size_bytes`. Removed from storage when the enquiry is deleted |
| `clients` | `name`, `company`, `email`, `phone`, `website`, `address`, `status` (active/inactive), `notes`. Health is computed in `services/clients.ts`: critical with an invoice 30+ days overdue, at risk with any overdue, else good |
| `client_contacts`, `client_notes` | People at a client (`role`, `email`, `phone`, one `is_primary`) and team notes on it |
| `proposals` | `number` ∪ (PRO-0001 from a sequence), `title`, `lead_id`/`client_id` (set null), customer snapshot (`customer_name/company/email`), `status` (draft/sent/viewed/accepted/rejected; *expired* is derived from `valid_until`), `items` jsonb (`description`, `quantity`, `unitPrice`), `subtotal`, `discount`, `tax_rate`, `tax`, `total`, `notes`, `terms`, `public_token` ∪, `sent_at`, `viewed_at`, `responded_at`, `response_note` |
| `invoices` | `number` ∪ (INV-0001), `client_id` (restrict), `proposal_id`, customer snapshot, `status` (draft/sent/paid/cancelled; *overdue* is derived from `due_date`), `issue_date`, `due_date`, items and money columns as proposals, `amount_paid`, `public_token` ∪, `sent_at`, `paid_at`, `last_reminder_at` |
| `payments` | `invoice_id` (cascade), `amount` > 0, `method`, `paid_on`, `reference`; recording one updates `amount_paid` and marks the invoice paid when the balance reaches zero |
| `leads` | `name`, `email`, `phone`, `company`, `budget` (pounds), `source`, `stage` (new/contacted/proposal_sent/negotiation/won/lost), `priority`, `assigned_to` → users, `next_follow_up`, `details`, `enquiry_id` ∪ → contact_enquiries, `client_id` → clients, `stage_changed_at` |
| `media` | `bucket`, `path`, `url`, `filename`, `mime_type`, `size_bytes`, `width`, `height`, `alt`, `uploaded_by` |
| `email_log` | Every email the site sends: `kind` (reply/proposal/invoice/reminder/auto_reply/enquiry_alert/digest/meeting/deliverable/team_alert), `to_email`, `subject`, `body` (plain text), `html` and `reply_to` (kept so a failed email can be sent again), `status` (sent/failed), `resend_id`, `error`, `attempts`, `last_attempt_at`, links `enquiry_id`, `lead_id`, `client_id`, `proposal_id`, `invoice_id`, `project_id` (all set null), `sent_by` → users. A record's Emails card lists the rows linked to it; Integrations lists them all |
| `activity_log` | `actor_id`, `actor_email`, `actor_type` (staff/client: everything a client does in the portal, and proposal answers by link), `action`, `entity_type`, `entity_id`, `summary`, `metadata` |
| `portal_users` | A client's portal login: `user_id` PK → users, `client_id` → clients (cascade), `status` (invited/active/suspended), `invited_at`, `last_login_at`, `created_by`, `phone`, `job_title` (the client edits these on Profile), `permissions[]` (any of finance/approvals/messages/milestones; all four by default). A user with an `admins` row is never let into the portal |
| `tasks` | The team's work on a project, never read by the portal: `project_id` (cascade), `milestone_id` (set null), `title`, `description`, `status` (backlog/todo/in_progress/review/done), `priority` (low/medium/high/urgent), `assignee_id` → users, `due_date`, `labels[]`, `checklist` (jsonb `[{text, done}]`), `position` (order within a column), `completed_at`, `created_by` |
| `meetings` | `project_id` (cascade), `client_id`, `cal_booking_uid` ∪ (a Cal.com booking; its time is Cal.com's), `title`, `starts_at`, `ends_at`, `meeting_url`, `status` (scheduled/completed/cancelled), `notes` (team only), `client_booked`, `attendee_name`, `attendee_email`, `created_by` |
| `project_contacts` | The client's people on a project: (`project_id`, `contact_id` → client_contacts) PK, `is_main` (one per project). Project emails and the progress digest go to the main contact |
| `portal_invites` | One live set-password link per portal login: `user_id` PK → users (cascade), `token_hash` (sha256, unique; the token itself is never stored), `expires_at` (7 days), `created_by`. Deleted once used |
| `projects` | `client_id` → clients (cascade), `name`, `summary`, `status` (planning/active/on_hold/completed/cancelled), `progress` 0–100, `start_date`, `due_date`, `budget` and `internal_notes` (team only, never read by the portal), `client_visible` |
| `deliverables` | `project_id` → projects (cascade), `title`, `description`, `status` (in_progress/awaiting_approval/changes_requested/approved), `due_date`, `submitted_at`, `approved_at`, `internal_notes` (team only), `client_visible` (default false since phase B), `file_path`/`file_name`/`file_size` (private bucket), `client_note` (what the client asked to change), `responded_at` |
| `project_milestones` | `project_id` → projects (cascade), `title`, `due_date`, `completed_at`, `position`, `client_visible` |
| `project_members` | The team on a project: (`project_id`, `user_id`) PK, `role` (shown to the client with the person's name, nothing else) |
| `client_documents` | Files shared with a client: `client_id` → clients (cascade), `project_id`, `title`, `category` (contract/brief/design/report/other), `path` (private bucket, unique), `filename`, `mime_type`, `size_bytes`, `client_visible` (default false), `uploaded_by` |
| `message_threads` | `client_id` → clients (cascade), `project_id`, `subject`, `created_by`, `last_message_at` |
| `messages` | `thread_id` → message_threads (cascade), `author_id`, `author_type` (client/staff), `body` (≤5000), `internal` (staff-only notes, never read by the portal) |
| `message_attachments` | `message_id` → messages (cascade), `path` (private bucket, unique), `filename`, `mime_type`, `size_bytes` |
| `message_reads` | When each person last read a thread: (`thread_id`, `user_id`) PK, `read_at`. Unread counts are per person |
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
   - Optional: `RESEND_API_KEY` and `EMAIL_FROM` (an address on a domain verified in Resend) to email invites, replies, proposals, invoices and reminders; `ADMIN_NOTIFY_EMAIL` for where new-enquiry alerts go (blank uses the site's contact email).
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
5. Client portal logins are normally given from the admin (a client's page → **Portal access**). From the command line instead (the client is found by the email on its record), or to reset one with `--reset`:
   ```bash
   npm run portal:user -- --client accounts@acme.com --email jane@acme.com --name "Jane" --password "a-long-password"
   ```
   With `SEED_PORTAL_PASSWORD` set, `npm run db:seed` also adds two demo clients with logins (`clienta@example.com`, `clientb@example.com`), their projects, deliverables and invoices, even into a database with data, plus milestones, the team, a message thread and shared documents (once per client, so it also fills in demo clients seeded earlier; the files need Storage set up). Rows marked INTERNAL or CLIENT B ONLY are there to check they never show to the wrong person.

Checks: `npm run lint`, `npm run typecheck`, `npx next build`.

## 7. Admin sections (built)

**Sidebar** (`config/admin-nav.ts`, filtered per role by `adminNavFor`): Overview (Dashboard, Analytics), Sales / CRM (Leads pipeline, Clients), Projects (All projects, badged with the projects that have client messages this person hasn't read), Content, People (Hiring, Users and roles), Inbox (Enquiries only), Growth (SEO, Marketing), System (Site settings, Integrations, Activity log). Related pages share one link and switch with tabs across the top (`SectionTabs`, tabs in `adminSectionTabs`): **Hiring** (Applicants, Job openings, Pipeline) and **Marketing** (Newsletter, Campaigns). A section link shows when the role can open any of its tabs, goes to the first it can, and lights up on all of them. Only the group holding the open page starts open; a label click folds or unfolds a group until the page moves to another group. A **Find a section** box filters the links (Enter opens the first match); hovering a link shows a pin button that adds it to a **Pinned** group at the top (up to 6, kept in the browser's localStorage). The top bar's search (Ctrl/⌘ K) also finds the tabs by name. Badges count only waiting work, and a folded group shows the total of its badges so nothing hides behind the fold. The top bar's **+** menu: Add lead, Add client, Start project, Write post, Post job.

**Retired addresses** (`redirects()` in `next.config.ts`, temporary 307s): `/admin/proposals/*` and `/admin/invoices/*` → Clients, `/admin/messages` → Projects where the client is waiting for a reply (a thread's own page `/admin/messages/[id]` stays, and its back link goes to its project's inbox), `/admin/tasks` → Projects, `/admin/deliverables` → Projects with deliverables waiting on the client, `/portal/proposals/*` and `/portal/invoices/*` → the portal Overview. The public `/proposal/[token]` and `/invoice/[token]` links already sent still open.


| Route | What it does |
|---|---|
| `/admin` | Role-aware: hero with what's waiting, inbox chart, **Today's priorities** (one line per kind of waiting work, late first: overdue projects, follow-ups due, projects where the client wrote last, deliverables sent back, new enquiries, projects due this week, deliverables awaiting the client, new leads, new applications; project lines open the projects list filtered to them (`?attention=`); built by `lib/dashboard-priorities.ts` from `getPriorityCounts` and the cards' own counts), stat cards (open leads and pipeline value, won this month, active clients, follow-ups due, then enquiries, applications, live posts, SEO health as room allows), hiring pipeline, recent applicants and enquiries (rows open in place), the last 10 changes, quick actions |
| `/admin/leads` | Sales pipeline: a board with a column per stage (count and value in each header), drag to move, or a paginated list; filters for search, owner, source, priority and date added; four headline numbers; CSV export. `?open=<id>` opens the lead drawer (stage, owner, priority, follow-up, contact, notes, history, Convert to client, delete), built like the applicant drawer. `/admin/leads/new` and `/admin/leads/[id]` hold the full form |
| `/admin/clients` | Clients list (status filter, search, a projects column, Start project on each row, CSV export), `/new`, `/[id]` and `/[id]/edit`. A client's page shows status and health (the worst of their running projects: at risk, or critical once one is past its due date), running and all projects, won leads, a **Projects** card with Start project, leads, portal messages, contacts (one primary), notes and history. A client with old invoices on file can't be deleted |
| `/admin/proposals` (retired) | List with status tabs (Draft, Sent, Viewed, Accepted, Declined, Expired), search and CSV export. `/new` (`?lead=` or `?client=` picks the customer) and `/[id]/edit` hold the builder: customer, line items with live totals, discount, VAT, valid until, notes and terms. `/[id]` shows the document, Send (emails the link, or shows it to copy when email isn't set up), Duplicate, Download PDF (print), history, and Create invoice once accepted |
| `/admin/invoices` (retired) | List with status tabs (overdue derived), search, CSV export. `/[id]` shows the document, Send, Send reminder when overdue, payments (part or full, with history), Cancel, delete drafts. Paid, cancelled and part-paid invoices can't be edited |
| `/admin/analytics` | Tabs Overview, Leads, SEO; ranges 7, 30, 90 days or custom (`?tab=&range=&from=&to=`). Hand-drawn charts: leads over time, conversion funnel, leads by source, client acquisition. CSV export of the whole report; PDF by printing |
| `/admin/notifications` | Everything the bell shows: mark read or unread, clear read ones. The top bar's bell polls the unread count every minute while the tab is visible |
| `/admin/pages`, `/admin/pages/[key]` | Visual page editor for Home, About, Services, Case studies, Careers and Contact: edit text and images, reorder, hide, add or remove sections, live preview on desktop/tablet/mobile, SEO fields, reset to defaults. |
| `/admin/services` | CRUD, publish toggle, reorder |
| `/admin/work` | Case studies CRUD: cover, gallery, metrics, tags, featured, publish, reorder |
| `/admin/blog` | Posts: draft/published/scheduled, author (team member), cover, rich text body, tags |
| `/admin/team`, `/admin/testimonials`, `/admin/technologies` | CRUD, visibility toggle, reorder |
| `/admin/careers` | Job openings CRUD: about the role, responsibilities / requirements / nice-to-have / benefits lists (`config/careers.ts`), open toggle, closing date |
| `/admin/applications` | Applicant tracking: a board with a column per stage (New, Shortlisted, Interviewing, Selected, Rejected), drag to move, per-stage lists, job filter. `?open=<id>` opens the applicant drawer: stage, 1–5 rating, team notes, CV download (10-minute signed URL), delete. The drawer is always mounted and slides on a CSS transform; links set `?open=` with `history.pushState`, so opening and closing never re-render the page on the server. It shows the applicant from the board's data at once and loads the notes and CV link with `loadApplicantAction` |
| `/admin/seo` | SEO Hub: Overview (health score and fixes, Search Console card), Search listings (bulk title/description/address editor), Structured data (JSON-LD builder), Redirects (with the 404 log), Settings (defaults, canonical address, robots.txt and sitemap control) |
| `/admin/enquiries`, `/admin/enquiries/[id]` | Inbox with status tabs and counts (spam only under its own tab), owner filter, search and CSV export. An enquiry's page has status, owner, team notes, history, reply by email, Convert to lead (then a link to that lead) and Create proposal. Quote requests are badged in the list and open with their brief (starting point, engagement, budget, start). Create proposal makes the enquiry a lead if needed, then opens `/admin/proposals/new?enquiry=<id>` with the customer, title and lines filled in (one line per thing they ticked under "What do you need?") and the brief and attachments beside the form. Every enquiry with files shows an Attachments card |
| `/admin/media` | Upload images (optimised to WebP sizes on upload) and videos (compressed in the browser, with a poster frame), filter by type, search, edit alt text or video title and poster, copy URL, delete (warns if the file is in use) |
| `/admin/settings` | Admins only by default: logo, favicon, contact details, social links, announcement bar |
| `/admin/users` | Users and roles: invite, resend an invite, change roles, suspend or reactivate, reset passwords, remove, and the permission matrix per role (save, discard, reset to defaults) |
| `/admin/activity` | Audit log with filters (record, action, person, date range, search) and CSV export; with `activity:delete`, remove single entries or clear the log (or one type) |
| `/admin/library` | Old address of the media library: redirects (308) to `/admin/media` with its filters |
| `/admin/projects` | Projects list (status tabs with counts, search, `?client=`, `?attention=` reply / changes / approval / late / due with a notice to clear it, health and progress columns), `/new` (`?client=` picks the client) and `/[id]/edit`. A project never changes client |
| `/admin/projects/[id]` | The project workspace. Header: client, status, health (on track / at risk / off track, from `PROJECT_HEALTH_SQL`: off track once past its due date, at risk with late tasks or milestones or a close deadline), and quick actions: Email client (to the main contact, logged on the project), Edit, schedule a meeting, Quick add a task, delete. `?started=1` (after Start project) shows a note to name it and add details. Six tabs (`?tab=`, only the open tab's data is read; `tasks`, `milestones`, `messages`, `emails`, `contacts` and `audit` still work as aliases): **Overview** (progress, next deadline, waiting on the client, conversations waiting for a reply; what needs attention; milestones; upcoming meetings; recent activity), **Board** (tasks as a board with drag-and-drop, a quick add per column and a dialog with checklist, labels, assignee, milestone and due date, or a list; All/Mine/Overdue/Urgent/High filters; `&task=<id>` opens one, which is where task notifications link; then **Milestones**: done switch, order, client visibility. Progress and status follow them by themselves), **Files** (deliverables with upload straight to the private bucket, a version number that rises with each new file, portal switch and the client's answer; documents), **Meetings** (the Cal.com booking card and every meeting, as before), **Inbox** (the project's conversations with unread and Needs reply, New message, paginated; `&thread=<id>` opens one in a side drawer with the reply box and marks it read; then the project's email log), **People & log** (the client's people on the project with email and phone, the main contact, Give portal access and per-login permissions; the client's **team member requests** with Approve and Turn down; the project's history; the progress digest preview and Send, which emails the main contact and posts a Progress update notification in the client's portal that says what was finished and what's next (`digestNotice`) and opens the project page) |
| `/admin/tasks` | Open tasks across every project by due date (All open, Mine, Overdue, Done; priority filter); each opens its project's board |
| `/admin/deliverables` | Deliverables across every project with status tabs and counts; edit, portal switch, download and delete in place |
| `/admin/integrations` | Resend and Cal.com: connected or not, the settings that matter (keys shown only as Set/Missing), the Cal.com webhook URL to copy and setup steps; sent/failed in the last 30 days; the **email log** with status and type filters and **Send again** on failed emails (`integrations:edit`; resends the stored HTML and counts the tries) |
| `/admin/faqs`, `hiring-pipeline`, `newsletter`, `campaigns` | Placeholders behind their permission: what the module will do, its phase, and where to go meanwhile (`config/roadmap.ts`) |
| `/admin/account` | Change your own password (signs out other devices) |

### Public forms

- **Contact** (`/contact`) saves to `contact_enquiries`.
- **Enquiry form** (`components/pages/enquiry/EnquiryForm`, fields in `config/sections/enquiry-form.ts`) is shared by the contact page and the quote request. Up to 3 attachments (10 MB each) upload straight to the private bucket through one-time URLs (`requestAttachmentUploadAction`), then the enquiry is saved with their paths; the server checks each file exists. Admins download them through `/admin/enquiries/[id]/attachments/[attachmentId]`, which signs a fresh link.
- **Quote request** (home page `quote` section, which replaced the price cards; a saved `pricing` section is read as `quote` via `renamedSections`): the shared enquiry form plus a budget question. Saves with `source = 'quote'`, "What do you need?" in `service_label`. (`starting_point` and `engagement` are kept for requests sent while the section had starting-point cards.)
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
- **Search**: the top bar searches sections and records (projects by their name, client or company; clients, leads, enquiries, applicants, posts, case studies, jobs) in one `union all` query, filtered by permission. Every word of the term must match somewhere in what a record is known by, in any order (`searchPatterns`, `ilike all`). Results are grouped by kind, and the panel says when it is searching, found nothing, or failed (with Try again).
- **Dates and times** (`lib/dates.ts`, the only formatter): stored in UTC, always formatted in a named zone, because the server runs in UTC. Screens show the viewer's own zone through `LocalTime` (the server and hydration use `DEFAULT_TIME_ZONE` from `config/time.ts`, then the browser's zone, so there is no hydration mismatch); meeting times add the zone's name, "30 Dec 2026, 12:00 (PKT)". Emails, digests, notifications, the activity log and CSV exports use `DEFAULT_TIME_ZONE` and print its name (`formatWithZone`). Plain dates (YYYY-MM-DD) are calendar days and never move.
- **Private uploads** (`lib/signed-upload.ts`, `lib/file-check.ts`): deliverables, documents, portal attachments, enquiry files and CVs all go the same way: the type and size are checked in the browser (`fileProblem`, rules in `config`), the server issues a one-time URL for one path, the browser PUTs the file straight to the private bucket, and the server checks what arrived (storage's type and size, not the browser's) before saving, deleting a file it refuses. Failures say what went wrong (too large, a type storage won't take, the connection dropped, storage not answering) and offer Try again; a portal message keeps its text and can be sent without the files. Storage errors are logged with the bucket and path (`StorageError`, `[storage]` in the logs) and shown to people as a plain message.
- **Billing**: `lib/billing` holds the money maths (`priceLines`: the discount comes off before VAT), shared by the builder's live totals and the services. Customer details are copied onto each proposal and invoice so a sent document never changes. PDFs are the browser's print (`PrintButton`); the admin chrome is `print:hidden`.
- **Customer links**: `/proposal/[token]` and `/invoice/[token]` live in the `(documents)` route group with their own root layout (light, `noindex`), outside the proxy. Drafts are never served. Opening a sent proposal in a browser marks it viewed (a client-side beacon, so mail scanners don't count); Accept and Decline are confirmed and rate-limited per hashed IP, update the lead (accept → won), log as the customer and notify the team. There is no scheduled job: overdue shows on the invoices badge, the list and the dashboard, and reminders are sent by hand.
- **Email**: `lib/email` sends through Resend's REST API and holds the branded templates (one HTML layout: dark header, white card, footer from site settings; invite, reply, proposal, invoice, reminder). Every admin send goes through `sendLoggedEmail` in `services/emails`, which writes an `email_log` row (sent or failed) linked to every record it concerns. `sendReply` (enquiry, lead or client) uses the site's contact address as reply-to, marks a new or in-progress enquiry replied and moves a new lead to contacted. Sending a proposal still moves its lead to proposal sent. Without `RESEND_API_KEY` nothing is emailed: Send marks the document sent and shows its link, and Email falls back to `mailto:`.
- **Enquiry screening and auto-reply**: `createEnquiry` runs `screenEnquiry` (`lib/enquiry-screen`, rules and weights in `config/enquiry-screen`). Signs of a pitch (a freelancer introducing themselves, links or guest posts for sale, marketplaces, "first page of Google", outsourcing, dollar rates) add up; asking us for something counts against it. At 3 or more the enquiry is saved as spam with the signs in `screen_note`, nobody is notified and nothing is sent; its page explains why and offers "Not a pitch, move to inbox". A real one notifies the team and, after the form has its answer (`after()`), `sendEnquiryEmails` sends two emails, both logged against the enquiry: the sender's "we've got it" (`enquiryReceivedEmail`: reference, time received, files attached; reply-to the site's contact address), and the team's alert (`enquiryAlertEmail`: every field, the message and a View in dashboard link; reply-to the sender) to `ADMIN_NOTIFY_EMAIL`, else the site's contact address. The sender's email repeats only a cleaned first name and the reference, so the form can't be used to send someone else text. A failed send is logged and never fails the form.
- **Composer and shortcuts**: `EmailComposer` (a button) and `EmailAction` (a table-row icon) open `EmailComposerDialog`. It is on an enquiry's page, the lead drawer, a lead card's hover strip (with New proposal), a client's page and the clients list (with New proposal and New invoice). `ProposalsTable` and `InvoicesTable` take an optional `access` for row shortcuts: Send, Duplicate and Create invoice; Send, Send reminder and Mark as paid (`markInvoicePaid` records the whole balance by bank transfer today; the payment can be removed on the invoice page).

### Meetings and email (Cal.com, Resend)

- **Cal.com** (Cloud, `CALCOM_BASE_URL=https://cal.com`; self-hosted also works) owns scheduling: it reads the team's Google Calendar, sends the confirmations and, through its Workflows, the 24-hour and 1-hour reminders (Resend can be its email provider). Settings: `CALCOM_BASE_URL`, `CALCOM_USERNAME`, `CALCOM_EVENT_SLUG`, `CALCOM_WEBHOOK_SECRET`, and optionally `CALCOM_API_KEY` (plus `CALCOM_API_URL` when self-hosted; Cloud uses api.cal.com) for sync and cancel. On Cloud the booker script loads from app.cal.com. `lib/calcom.ts` is server-only, so no key reaches a page.
- **Which project**: every booking link carries `metadata[ref]` = `<project id>.<c|t>.<HMAC>` (signed with the webhook secret; `t` marks the team's own booking link, `c` the client's). The webhook only saves bookings whose reference checks out, and saves them on that project's own client, so a client can't attach a booking to someone else's project or pass their booking off as the team's. A repeated or late webhook never brings a cancelled booking back.
- **Webhook** `POST /api/webhooks/calcom` (outside the proxy's gate): checks `X-Cal-Signature-256` (hex HMAC-SHA256 of the raw body) before reading it, then `services/cal-meetings.ts` upserts on `cal_booking_uid`: created → a new meeting, rescheduled → the row follows the new uid, cancelled → status cancelled. A repeated webhook changes nothing and tells nobody. New, moved and cancelled bookings notify staff with `projects:edit` and the client's logins, are logged on the project, and (when the client booked) email the team inbox. Other events answer 200 and are ignored.
- **Team emails** (`sendTeamAlert`, to `ADMIN_NOTIFY_EMAIL` or the site's contact email, after the change is committed): a client booked, moved or cancelled a meeting; a proposal was opened, accepted or declined (by link or portal); a deliverable was approved or changes were asked for. **Client emails**: a deliverable ready for review goes to the project's main contact (or the client's email), along with the in-portal notification. Every email is in `email_log` with its HTML, so a failed one can be sent again from Integrations.

### Client portal (`/portal`)

Phase A: sign-in, routing, tenant isolation, the shell and the Overview. Phase B: every client-facing tab. Built on the admin's auth, so nothing new holds a session.

- **Who is a client**: a `users` row with a `portal_users` row (one client each) and no `admins` row. Staff and clients sign in through the same Better Auth, but `/login` only accepts admin emails and `/portal/login` only active client emails (`isPortalEmail`), and each area's gate checks its own table on every request. A client on `/admin` or `/login` lands on `/portal`; staff on `/portal` land on `/admin`. Logins are given from the admin (below), by `npm run portal:user` or by the seed.
- **Sign-in endpoints**: `/api/auth/*` answers only `get-session` and `sign-out`; every sign-in, password change and invite runs through Server Actions (rate limited per email, table-checked, logged), so posting to Better Auth's sign-in endpoint directly is a 404.
- **Gate**: `requireClientSession()` (`lib/portal-auth.ts`) on every portal page and action returns a `PortalActor` whose `clientId` comes from `portal_users` and whose name is read fresh (so a Profile change shows at once). `getPortalAccess` isn't cached, so a suspended login is out on its next request. Download routes use `getPortalSession()` and answer 401 instead of redirecting. Sessions are Better Auth's (httpOnly, `SameSite=Lax`, `Secure` on https).
- **Hidden projects**: a project with `client_visible = false` isn't in the portal, and neither is anything on it: deliverables, milestones and meetings join the project, and conversations and documents go through `shownToClient` (no project, or a shown one). The client isn't notified about work on it either: `notifyClient(…, projectId)` tells nobody while the project is hidden, and staff replies, new conversations and deliverables for review skip the notice and email. Showing the project brings it all in.
- **Tenant isolation**: portal services take the actor, never a client id, and scope every query to `actor.clientId`: `services/portal.ts` (overview, projects, deliverables), `portal-messages.ts`, `portal-documents.ts`, `portal-account.ts`, and the client functions at the end of `invoices.ts` and `proposals.ts` (`listClientInvoices`, `getClientInvoice`, `listClientProposals`, `getClientProposal`, `respondToClientProposal`). Projects and deliverables go through `projects.client_id`, proposals through their client or the lead that became it, messages through `message_threads.client_id`. Every `[id]` page and route validates the id and queries by id **and** client, so another client's record, a hidden one or a bad id is the same 404. Drafts never show; neither do rows with `client_visible = false` or messages with `internal = true`.
- **Safe fields only**: portal queries select named, client-safe columns, and the DTO mappers in `models/portal.ts` (`toClientProject`, `toClientDeliverable`, `toClientMilestone`, `toClientTeamMember`, `toClientInvoice`, `toClientProposal`, `toClientDocument`, `toClientThread`, `toClientMessage`, `toPortalProfile`) copy named fields only. No budget, internal notes, team emails, who created a record, invoice ids of proposals or file paths reach a page.
- **Files**: deliverable files, shared documents and message attachments live in the private bucket. Pages link to `/portal/deliverables/[id]/download`, `/portal/documents/[id]/download` and `/portal/messages/[threadId]/attachments/[attachmentId]` (`lib/portal-download.ts`), which check the session and ownership and redirect to a fresh 2-minute signed URL. A client uploads message files straight to storage: `requestPortalUploadAction` (type and size checked, 15 per 10 minutes) issues a one-time URL under `portal/<client id>/messages/<uuid>/`, and sending checks every path is in that folder and that storage reports an allowed type and ≤10 MB. Files a client shares from Documents go the same way into `portal/<client id>/shared/<uuid>/` (`requestShareUploadAction`, up to 50 MB, the project files' types: `PROJECT_FILE_RULES`, which adds MP4, MOV and WebM videos to what a message may carry); that folder is what marks a document as the client's (`sharedByClient`), so no column was added. Invoice and proposal PDFs are the printable `/invoice/[token]` and `/proposal/[token]` pages.
- **Pages**: `(auth)` (light card, its own root layout) holds `/portal/login` and `/portal/forgot-password`; `(app)` (dark admin theme, its own root layout with toasts, `instant = false` like the admin shell) holds the shell (tabs from `config/portal.ts`, top bar with the client's company, the bell with the unread count, and the account menu) and:
  - **Overview**: active projects, average progress, next deadline and (with approvals) deliverables waiting on them; projects with progress; recent activity (deliverables ready and approved, milestones reached); alerts for work to approve, unread messages and a deadline within 7 days.
  - **Projects** and one project: progress, dates, a **Latest progress** card by the digest's rules (milestones finished in the last `RECENT_PROGRESS_DAYS` with what each covered, the next step, deliverables waiting for their review, the next meetings; each part only for logins allowed that part), deliverables, milestones and the team (name and role).
  - **Deliverables**: every visible one, those ready for review first, with the file to download. **Approve** or **Request changes** (a note is required) in a dialog, only while `awaiting_approval`; logged as the client and staff with `deliverables:edit` are notified.
  - **Invoices** and one invoice: the document, status, what's left, payments received and how to pay (bank transfer; no online payment yet).
  - **Proposals** and one proposal: the document and **Accept** or **Decline** with an optional note in a dialog while it's open. It shares `answerProposal` with the public link, so the rules (expiry, answered once, lead to won, staff notified) are the same; opening it marks it viewed.
  - **Messages**: conversations with the newest message and a per-person unread count, narrowed to one project with `?project=` (chips with each project's unread count; older ones without a project under General); **New message** (subject, a project, files); a thread page with a reply box. Opening a thread marks it read from the browser (`ThreadReadBeacon`), so prefetches don't. Staff with `messages:view` are notified of each client message. Sending is limited to 10 a minute.
  - **Documents**: the team's shared files grouped by category, then **Shared with the team**: files the client's people shared, each with who shared it. **Share a file** (with the `documents` permission and a running project) uploads a file, picks the project (only asked when there are several) and an optional title (the file name otherwise); the row is saved with `client_visible` on, staff with `projects:view` are notified with a link to the project's Files tab, where it shows as **From client** with no portal switch. Whoever shared a file can **Remove** it (row and file); nobody else at the client can.
  - **Meetings**: book a call in Cal.com's booker, embedded here (`CalBooker`, with Open in a new tab) and filled in with the client's name and email; with more than one running project they pick which first. Upcoming meetings with a Join link, then past and cancelled ones. `services/portal-meetings.ts` reads by `client_id` on both the meeting and its project, and never the team's notes.
  - **Profile**: a **photo** (picked, shrunk in the browser by `lib/image-shrink.ts`, then cropped to a 256 px WebP on the server by `squarePhoto`, which also drops EXIF; stored privately at `portal/<client id>/photos/<user id>/<uuid>.webp` with the path in `users.image`; the old one is deleted), name, phone and job title; company details read-only; change password (current + new; other sessions are signed out, via `replaceOwnPassword`, shared with the admin's).
  - **Notifications**: the top bar's bell opens the same dropdown as the admin's (`NotificationDropdown`: the newest eight, read or unread, Mark all read, View all), and only plain `/portal/...` links are followed from it (`isPortalPath`). The page: the client's own rows in `notifications` (by user id, so staff and clients never see each other's), paginated, open (marks read and follows only plain `/portal/...` links) or mark read, and mark all read. Clients are notified (`notifyClient`) when an invoice or proposal is sent to them and when a payment is recorded.
  - Any other `/portal/...` address is the portal's 404 (`[...missing]`).
- **Giving access** (admin, a client's page → **Portal access**, `services/portal-access.ts`): staff with `clients:view` see the client's logins; with `clients:edit` they invite someone by name and email, resend a link, send a new-password link to an active login, suspend (their sessions are deleted at once), restore or remove (the `users` row goes too). An invite makes a `users` row with no password, a `portal_users` row with status `invited` and a `portal_invites` row, and emails the person a one-time link to `/portal/invite/[token]` (7 days, `lib/invite-tokens.ts`, shared with the admin team's invites) plus the portal sign-in address. **No password is ever emailed.** Without Resend set up, the link is shown to copy instead. The invite email isn't written to `email_log`, so the token doesn't sit in the database. An email already used by staff or another client is refused. Every service call checks the login belongs to the client in the URL.
- **Setting the password**: `/portal/invite/[token]` (rate limited) checks the token's hash, sets the password, turns the login `active`, deletes the link and every session for that user, then sends them to `/portal/login` with their email filled in. A new link replaces the old one; a used or expired link shows a "ask for a new one" page.
- **Forgot password** isn't self-serve yet: it notifies staff with `clients:edit` (who send a new-password link from Portal access) and logs it, with the same answer for every address.
- **Profile photos** (`lib/profile-photo.ts`): never public. `/portal/photos/[userId]` serves a photo to a signed-in client for themselves or a colleague at the same client, `/admin/photos/[userId]` to staff with `clients:view`; anything else is 404. The address carries the file's uuid (`?v=`), so a new photo is a new address and the browser may cache each for a year. The portal's account menu and the admin's Portal access list show them, initials otherwise (`UserAvatar`). Removing a portal login deletes its photo too.
- **Activity**: everything a client does in the portal (sign-ins, reset requests, deliverable answers, proposal answers, messages, files shared or removed, profile, photo and password changes) is logged with `actor_type = 'client'`.
- **Client messages in the admin** (`services/client-messages.ts`): conversations are read in each project's **Inbox** tab (`staffThreadHref`), with the subject, the newest message, a per-staff unread count and a Needs reply badge when the client wrote last; a client's page lists their latest. A conversation shows every message, internal notes marked, with a reply box: a reply reaches the client's portal (and notifies their logins), an **Internal note** never does. Opening one marks it read for that staff member only. `/admin/messages` redirects to the projects waiting for a reply, except `?show=unassigned` (optionally `&client=`), which lists the older conversations without a project; each opens on its own page with **File under a project** (`assignThreadToProject`, a project of the same client), after which it lives in that project's Inbox. The sidebar badge on All projects counts projects with unread client messages. Staff need `messages:view` to read and `messages:create` to reply. A client's new message notifies staff with a link to the project's Inbox.
- **Portal permissions** (`portal_users.permissions`, set per login on a project's People & log tab by staff with `clients:edit`, or chosen when approving a team member request): **finance** (retired with invoices and proposals: a stored one is dropped when the session is read), **approvals** (approve or send back deliverables), **messages** (the Messages tab), **milestones** (milestones on a project), **meetings** (the Meetings tab) and **documents** (the Documents tab). Projects and deliverables are always visible. The services refuse calls without the permission (`assertPortalCan`, `lib/portal-permissions.ts`), pages behind one 404 (`requirePortalPermission`), and the tabs this login can't use are left out of the nav once the session is read.
- **Team** (`/portal/team`, `services/team-requests.ts`): every login at the client (name, job title, email, Active / Pending invite / Suspended, "you"), their requests with the decision and reason, and **Request new member** (name, email, job title, how they work with you, suggested permissions; 5 an hour per login). The seat limit is `PORTAL_MEMBER_LIMIT` (default 5), counting logins and open requests. An email that already has a login or an open request gets the same answer either way, so addresses can't be looked up. Staff with `clients:edit` are notified and decide on the client's page or the project's People & log tab; the client is notified of the answer. Approving runs in one transaction (seat check, login, contact, request marked) and emails the link after it commits.
- **Not yet**: managing the project team (`project_members`) from the admin, and attachments on staff replies.

## 8. Pending

- **Simplified Agency OS, Phase 3**: run `supabase/migrations/20261225000000_phase3_emails.sql`; without it every message, team request and meeting email fails to log (and message emails don't go). Set `CRON_SECRET` on the host for meeting reminders (Vercel Hobby allows one run a day, which `vercel.json` uses; on another host call the route daily or hourly with the bearer header). In Cal.com, connect Google Calendar (Settings › Calendars) and set its own reminders in Workflows. The embedded booker loads `<CALCOM_BASE_URL>/embed/embed.js`; check the booking's `metadata[ref]` reaches the webhook on the live instance.
- **Simplified Agency OS, Phase 2**: run `supabase/migrations/20261224000000_team_requests.sql` (`npm run db:migrate`) before using it: the dashboard, the client page and the portal's Team page read `team_member_requests`. `message_threads.project_id` stays nullable for the older conversations; make it required once none are left under `/admin/messages?show=unassigned`. Delete `src/_legacy/` once the retired proposals and invoices are no longer wanted.
- **Client portal**: managing the project team from the admin, attachments on staff replies, a self-serve password reset, online invoice payment.
- **Agency OS, after Phase 4**: run `docs/qa-test-plan.md` against a live database, Resend and Cal.com; the Cal.com v2 API calls (sync, cancel, book from the form) are untested against a live account. Known gaps: rate limits are in memory per server instance (fine on one server; use the database or Redis when scaling out), and the workspace reads its header before the tab's data (one extra round trip). Invoice-overdue emails still go out by hand (Remind); automatic ones would need a scheduled job. Also still to build: the Projects analytics tab, newsletter and campaigns.
- **Phase 1:** public design system (`components/ui` additions, `components/layout` header/footer/nav), motion (`motion` package, reduced-motion aware).
- **Phase 2:**
  - Remove `gsap`, `@gsap/react`, `lenis`, `three` and the old components.
- **Phase 5:** accessibility audit, favicon from Site Settings.
- **Later:** website traffic on the dashboard (needs an analytics source), Google Search Console data via its API (needs a service account; the Overview card shows sample data until then).
- **To confirm with Wispa:** every line marked `DRAFT` in `src/config/sections/*` and `src/config/seed/*`, plus the contact details in `src/config/site.ts`.
