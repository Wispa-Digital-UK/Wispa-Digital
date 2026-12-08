# Wispa Digital: architecture

Marketing site + admin CMS for Wispa Digital. Updated after each build phase.

**Status (7 Dec 2026):** the admin panel, database, auth and route protection are built (brief phases 3 and 4, done first at the owner's request). The new public site (phases 1–2) and the final pass (phase 5) are still to do. Until then, the old one-page site is served from `src/app/(website)/`.

---

## 1. Stack

| Concern | Choice |
|---|---|
| Framework | Next.js 16.4 App Router, `cacheComponents: true`, React 19.3, TypeScript strict |
| Styling | Tailwind CSS 4, tokens in `src/app/theme.css` (navy `#0B1220`, accent `#5B8CFF`, off-white `#F7F8FA`, 12px radius) |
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
    admin/                  admin root layout + one folder per section (page.tsx, actions.ts)
    login/                  admin sign-in (own root layout)
    api/auth/[...all]/      Better Auth handler (the only route handler)
  components/
    ui/                     primitives: Button, Card, Input/Select/Switch, FormField, Badge,
                            Table, Modal, Pagination, EmptyState, CmsImage, Logo
    admin/                  shell, nav, AdminForm, fields, json-fields, MediaPicker,
                            MediaLibrary, RichTextEditor, row actions, StatusBadge…
    forms/                  one form per entity + LoginForm + PageContentForm
  config/                   admin-nav, options (enums), site defaults,
                            pages/* (editable copy specs + defaults), seed/* (starter content)
  lib/                      env, db, auth, session (DAL), permissions, storage, revalidate,
                            actions (runAction), page-fields, rich-text, rate-limit, validations/*
  models/                   row types, table constants, row → domain mappers
  services/                 all business logic + SQL (server-only)
  types/                    ImageRef, RichTextDoc, ActionResult, AdminRole…
  hooks/                    useMediaUpload, useCopyToClipboard, useIsClient
```

Data flows one way: `app/` → `services/` → `models/` + `lib/db`. Client components import Server Actions, never services.

## 3. Request flow and security

1. **`src/proxy.ts`** redirects `/admin/*` to `/login?next=…` when there is no Better Auth session cookie, and sends `/login` to `/admin` when there is one. It's an optimistic check only.
2. **`requireAdmin()`** (`src/lib/session.ts`) is the real gate. It validates the session with Better Auth **and** requires a row in `admins`. It runs on every admin page and at the start of every Server Action.
3. **Services** call `assertCan(actor, permission)` before every mutation (`src/lib/permissions.ts`):
   - Editors have `content:write`, `media:manage`, `settings:write`, `inbox:manage` and `activity:read`.
   - Owners have all of those plus `users:manage`.
4. **Login** (`src/app/login/actions.ts`):
   - Checks that the email belongs to an admin.
   - Rate-limits attempts per IP and per email (in memory, per server instance).
   - Then signs in through `auth.api.signInEmail`. The `nextCookies` plugin sets the cookie.
5. **RLS** is enabled on every table with no policies, so Supabase's public Data API (anon key) can't read anything. The app connects with the database role, which bypasses RLS.

With Cache Components, reading cookies outside `<Suspense>` is a build error. That's why:
- The admin layout's shell is static.
- The nav and user menu stream inside `<Suspense>`.
- Pages render under `app/admin/loading.tsx`.

## 4. Editing → live site

Every admin mutation:

1. Validates input with Zod (`src/lib/validations/*`, `src/lib/page-fields.ts`).
2. Runs in a transaction and writes an `activity_log` row in that same transaction.
3. Calls `revalidateEntity()`, `revalidatePage()` or `revalidateSettings()` (`src/lib/revalidate.ts`). These run `updateTag()` for the cache tags and `revalidatePath()` for the public paths.

Public reads in services use `'use cache'` + `cacheTag(...)`, so they're cached until the next save:
- `listPublishedServices`
- `getPageContent`
- `getSiteSettings`
- and the others like them.

Blog reads also use `cacheLife("minutes")`, so scheduled posts appear on time. Phase 2 pages only need to call these functions.

### Editable page copy

Each page's copy is described once in `src/config/pages/*.ts`, with `definePage` + field builders `f.text`, `f.textarea`, `f.link`, `f.image`, `f.richtext` and `f.list`. That one spec drives three things:
- the admin editor (`PageContentForm`),
- the server validator (`groupsSchema`),
- the TypeScript type of the content (`PageContent<"home">`).

The DB (`page_content.content`) stores what admins save. `getPageContent()` merges it field by field over the config defaults. A field added later shows its default until someone edits it.

### Images

Every image field stores an `ImageRef` (`{ src, alt, width, height, mediaId }`) as jsonb, and is picked through the **Media Library picker** (`ImagePicker` / `MediaPicker`). A typed URL is allowed as a fallback.

Uploads go straight from the browser to Storage, so large files never pass through Next:
1. A Server Action issues a signed upload URL.
2. The browser PUTs the file to it.
3. A second Server Action records the `media` row.

Deleting an image that's still in use asks for confirmation first.

## 5. Database

Migration: `supabase/migrations/20261207000000_init.sql`. All ids are uuid except `activity_log.id`, which is a bigint identity.

| Table | Purpose / key columns |
|---|---|
| `users`, `sessions`, `accounts`, `verifications` | Better Auth (snake_case mapping in `src/lib/auth.ts`). The password hash is in `accounts.password` (provider `credential`). |
| `admins` | `user_id` PK → users, `role` (`owner`/`editor`), `created_by` |
| `site_settings` | Single row (id = 1): `site_name`, `logo`, `favicon`, `contact_email/phone`, `address`, `social_links`, `seo_title/description`, `og_image`, `announcement_*` |
| `page_content` | `page_key` PK, `content` jsonb, `updated_by` |
| `services` | `slug` ∪, `title`, `icon`, `short_description`, `body`, `deliverables[]`, `cover`, `seo_*`, `sort_order`, `is_published` |
| `case_studies` | `slug` ∪, `title`, `client_name`, `summary`, `cover`, `challenge/solution/results` (rich text), `metrics` jsonb, `gallery` jsonb, `tags[]`, `year`, `project_url`, `is_featured`, `sort_order`, `is_published`, `seo_*` |
| `team_members` | `name`, `role`, `photo`, `bio`, `linkedin_url`, `sort_order`, `is_published` |
| `blog_posts` | `slug` ∪, `title`, `excerpt`, `cover`, `body`, `author_id` → team_members, `tags[]`, `status` (draft/published), `published_at` (a future date means scheduled), `reading_minutes`, `seo_*` |
| `testimonials` | `quote`, `author_name/role`, `company`, `avatar`, `case_study_id` → case_studies, `sort_order`, `is_published` |
| `technologies` | `name`, `category`, `logo`, `description`, `sort_order`, `is_published` |
| `job_openings` | `slug` ∪, `title`, `department`, `location`, `employment_type`, `work_mode`, `salary_range`, `summary`, `body`, `closes_at`, `is_open`, `sort_order` |
| `job_applications` | `job_id` → job_openings (set null) + `job_title` snapshot, applicant fields, `cv_path` (private bucket), `status` (new/reviewed), `reviewed_by/at`, `ip_hash` |
| `contact_enquiries` | `name`, `email`, `service_id` → services (set null) + `service_label`, `message`, `status` (new/handled), `handled_by/at`, `ip_hash` |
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
   - `SEED_OWNER_*`.
3. Install and set up the database:
   ```bash
   npm install
   npm run db:migrate     # creates tables + buckets
   npm run db:seed        # owner account, settings defaults, starter content (only into empty tables)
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
| `/admin` | Counts, new enquiries, recent activity |
| `/admin/pages`, `/admin/pages/[key]` | Edit copy for Home, About, Services, Work, Technologies, Careers, Blog, Contact, Privacy, Terms. Each page has its own SEO fields and a reset-to-defaults option. |
| `/admin/services` | CRUD, publish toggle, reorder |
| `/admin/work` | Case studies CRUD: cover, gallery, metrics, tags, featured, publish, reorder |
| `/admin/blog` | Posts: draft/published/scheduled, author (team member), cover, rich text body, tags |
| `/admin/team`, `/admin/testimonials`, `/admin/technologies` | CRUD, visibility toggle, reorder |
| `/admin/careers` | Job openings CRUD, open toggle, closing date |
| `/admin/applications` | Inbox: filter, view, mark reviewed, download CV (10-minute signed URL), delete |
| `/admin/enquiries` | Inbox: filter, view, mark handled, delete |
| `/admin/media` | Upload, browse, search, edit alt text, copy URL, delete (warns if the image is in use) |
| `/admin/settings` | Logo, favicon, contact details, social links, SEO defaults, announcement bar |
| `/admin/users` | Owners only: create admins, change roles, reset passwords, remove. The last owner can't be removed or demoted. |
| `/admin/activity` | Read-only audit log with an entity filter |
| `/admin/account` | Change your own password (signs out other devices) |

## 8. Pending

- **Phase 1:** public design system (`components/ui` additions, `components/layout` header/footer/nav), motion (`motion` package, reduced-motion aware).
- **Phase 2:**
  - Build the public route group to replace `src/app/(website)/`, using the cached service reads and `getPageContent()`.
  - Public contact and application forms: services to create enquiries and applications (honeypot + `ip_hash` rate limit, CV upload to the private bucket).
  - Server-side Tiptap renderer.
  - Remove `gsap`, `@gsap/react`, `lenis`, `three` and the old components.
- **Phase 5:** accessibility audit, metadata/OG images per page, `sitemap.ts`, `robots.ts`, favicon from Site Settings.
- **To confirm with Wispa:** every line marked `DRAFT` in `src/config/pages/*` and `src/config/seed/*`, plus the contact details in `src/config/site.ts`.
