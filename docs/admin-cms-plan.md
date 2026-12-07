# Wispa admin dashboard + CMS: architecture and build plan

## 0. Adjustments to the original brief

The brief targets "Next.js 14+". This repo runs **Next 16.4 / React 19.3 with `cacheComponents: true`**, so a few conventions differ:

| Brief says | What we do instead | Why |
|---|---|---|
| `middleware.ts` | `src/proxy.ts` | `middleware` is deprecated and renamed to `proxy` in Next 16. |
| Auth check in `admin/layout.tsx` | The proxy does an optimistic redirect only. The real check is `requireAdmin()` in a guard component inside `<Suspense>` in the dashboard layout, and again in **every** Server Action. | With Cache Components, `cookies()` outside a Suspense boundary is a build error. The Next docs also say not to rely on Proxy for authorization. |
| `revalidatePath` | Public reads use `'use cache'` + `cacheTag('page:home')` etc. Publish calls `updateTag()`. | Fully static public pages that refresh instantly on publish. |
| One `app/layout.tsx` | **Two root layouts**: `app/(public)/layout.tsx` and `app/admin/layout.tsx` | Tailwind's preflight would break the site's hand-written CSS. With separate root layouts, Tailwind CSS only loads in the admin. |
| Tiptap + BlockNote | Tiptap 3 only (slash menu, drag handle, tables, embeds) | BlockNote wraps its own Tiptap version, which risks conflicts and doubles the bundle. Tiptap covers every feature in the brief. |
| TanStack Query | Not used at first | Server Components + Server Actions + `useOptimistic` cover the admin. We add it only if a screen needs client caching. |

The site today is **one long page** (`src/app/page.tsx`, 13 sections, copy in `src/lib/content.ts`). The CMS will:
- seed the Home page's sections from `content.ts`, so the site renders the same on day one, and
- add About, Services, Portfolio and Contact pages that are built from the same section types.

## 1. Folder structure

```
supabase/
  migrations/20261125000000_cms_schema.sql   # schema, RLS, storage, publish functions (done)
scripts/
  seed-content.ts                  # content.ts → sections/projects/services rows
src/
  proxy.ts                         # refresh Supabase session; bounce /admin/* without a session cookie
  app/
    favicon.ico
    (public)/                      # ROOT LAYOUT #1: the marketing site
      layout.tsx                   # fonts, globals.css, sections.css, Lenis, cursor (today's layout)
      page.tsx                     # "/"  → <PageRenderer slug="home" />
      [slug]/page.tsx              # /about /services /portfolio /contact (any CMS page)
      work/[slug]/page.tsx         # project case study
      blog/page.tsx
      blog/[slug]/page.tsx
      not-found.tsx
      actions.ts                   # submitContact (Zod + honeypot + rate limit)
    admin/                         # ROOT LAYOUT #2: the dashboard (Tailwind lives only here)
      layout.tsx                   # <html>, admin.css, ThemeProvider, Toaster
      admin.css                    # @import "tailwindcss"; shadcn tokens (light + dark)
      login/
        page.tsx
        actions.ts                 # signIn / signOut
      (dashboard)/
        layout.tsx                 # Sidebar + Topbar shell; <Suspense><AdminGuard/></Suspense>
        loading.tsx
        error.tsx
        page.tsx                   # overview: stats, activity, quick actions
        pages/
          page.tsx                 # list of pages + publish state
          [id]/page.tsx            # page builder (sections, SEO, preview, publish)
          actions.ts
        projects/  services/  team/  testimonials/  posts/
          page.tsx                 # data table
          new/page.tsx
          [id]/page.tsx            # form (+ Tiptap body for projects/services/posts)
          actions.ts
        messages/
          page.tsx                 # inbox (filter by status)
          [id]/page.tsx
          actions.ts
        media/page.tsx             # media library
        settings/page.tsx          # general, navigation, footer, social, SEO defaults
    api/
      preview/route.ts             # verify admin → draftMode().enable() → redirect
      preview/exit/route.ts
    sitemap.ts
    robots.ts
  components/
    site/                          # public site (today's components, moved)
      Nav.tsx Loader.tsx Cursor.tsx Marquee.tsx MotionKit.tsx SmoothScroll.tsx ...
      sections/                    # Hero.tsx … Footer.tsx, now prop-driven, not importing content.ts
      PageRenderer.tsx             # sections[] → registry component
      RichText.tsx                 # Tiptap JSON → HTML (server-side, sanitised)
    admin/
      shell/                       # Sidebar, MobileNav (Sheet), Topbar, Breadcrumbs, UserMenu, ThemeToggle
      dashboard/                   # StatCard, ActivityFeed, QuickActions, ViewsChart
      page-builder/                # SectionList (dnd-kit), SectionCard, AddSectionDialog,
                                   # SectionForm, SeoPanel, PublishBar, PreviewPane, RevisionHistory
      editor/                      # TiptapEditor, Toolbar, SlashMenu, BubbleMenu, extensions/
      media/                       # MediaLibrary, MediaPicker (dialog), UploadDropzone, ImageField
      forms/                       # field components bound to RHF: Text, Textarea, List, Image, Link, Switch
      data-table/                  # DataTable, columns helpers, StatusBadge, RowActions
    ui/                            # shadcn/ui (button, card, dialog, sheet, dropdown-menu, form, ...)
  lib/
    supabase/
      server.ts                    # cookie-bound client (admin, Server Actions)
      public.ts                    # cookie-less anon client, safe inside 'use cache'
      browser.ts                   # client components (Storage uploads)
    auth/dal.ts                    # getSessionUser(), requireAdmin(): the one place auth is decided
    cms/
      queries.ts                   # cached public reads (cacheTag per page/collection)
      tags.ts                      # tag names shared by reads and updateTag()
      sections/
        registry.ts                # type → { label, icon, schema, defaults, Component, Form }
        schemas.ts                 # Zod schema per section type
      collections/schemas.ts       # Zod schemas for projects, services, team, ...
    validation/                    # shared Zod helpers (slug, image, link)
    utils.ts                       # cn(), formatters
    content.ts                     # kept only as seed source; removed from runtime imports
    gsap.ts sculpture.ts shopifyArt.ts
  types/
    database.ts                    # `supabase gen types typescript` output
    cms.ts                         # Section, PageSnapshot, ImageRef, ...
```

## 2. Database

See `supabase/migrations/20261125000000_cms_schema.sql`. Summary:

- **Working copy vs live.** Admins edit `pages.title`, `pages.seo` and `sections` rows. `publish_page()` writes a snapshot of the visible sections to `pages.published` and the full state to `page_revisions`. The public site reads only `pages.published`. `has_unpublished_changes` drives the "Unpublished changes" badge. `restore_page_revision()` loads a past version back into the working copy.
- **Collections** use `status` + `published_at`. A future `published_at` gives scheduled posts.
- **Autosave** goes to `posts.draft` / `projects.body_draft` / `services.body_draft`. Publish copies it to the live column. Anon has no grant on the draft columns.
- **RLS** is on all 14 tables. Writes are admin only (`is_admin()` checks `profiles.role`). Anon can read published rows only, restricted by **column grants**, and can insert contact messages. Members can't change their own `role`.
- **Storage**: a public-read `media` bucket with a 10 MB limit and a MIME allow-list. Only admins can write.
- **Dashboard data**: `activity_log` is filled by triggers (autosave bursts collapse into one entry). `page_view_daily` is a cookie-free daily counter updated through `track_page_view()`.

Tested against Postgres (PGlite) with 34 checks covering the publish/dirty/restore flow and anon, member and admin permissions. All pass.

## 3. Build plan

Each module ends in a working, buildable state.

| # | Module | Delivers | Done when |
|---|---|---|---|
| 0 | **Supabase setup** (you) | Create project; run migration; Auth → disable sign-ups; create your user; promote with `update profiles set role='admin'`; fill `.env.local` | You can log in to the Supabase dashboard and see the tables |
| 1 | **Foundation** | Install deps; Tailwind v4 + shadcn (admin only); split into two root layouts with no visual change to the site; Supabase clients; `proxy.ts`; `dal.ts`; generated types | `next build` passes; the public site looks identical |
| 2 | **Auth** | `/admin/login` (RHF + Zod), sign-in/out actions, admin guard, non-admin rejection screen | Unauthenticated → login; member → "no access"; admin → dashboard |
| 3 | **Admin shell** | Collapsible sidebar, mobile drawer, top bar, breadcrumbs, user menu, dark mode, skeletons, error boundaries | Works from 360 px to desktop, keyboard navigable |
| 4 | **Section registry + public site on CMS** | Make the 13 section components prop-driven; registry with Zod schemas; `PageRenderer`; seed script; cached reads + tags; new pages routes | Home renders from Supabase and matches today pixel for pixel |
| 5 | **Media library** | Upload (drag-drop, multi, progress), grid/list, alt text, delete (checks usage), `MediaPicker` + `ImageField` | Images upload to Storage and can be picked into forms |
| 6 | **Page builder** | dnd-kit reorder, add/duplicate/remove/hide sections, per-type forms, SEO panel, debounced autosave, Publish, revisions, live preview (draft mode, side-by-side iframe) | Every field on every page is editable and publishes live |
| 7 | **Tiptap editor** | Headings, marks, lists, links, images (via MediaPicker), code blocks, tables, YouTube/embeds, slash commands, drag handle, undo/redo, character count; server-side renderer | Editor used by posts/projects/services |
| 8 | **Collections CRUD** | Projects, Services, Team, Testimonials: data tables, forms, ordering, status | Portfolio/Services pages are fed by the collections |
| 9 | **Blog** | Posts with autosave, scheduled publishing, reading time; `/blog`, `/blog/[slug]` | Draft → schedule → goes live on time |
| 10 | **Messages** | Public contact action (Zod, honeypot, rate limit); inbox with read/archive/spam and reply-by-email link | Form submission appears in the inbox and the activity feed |
| 11 | **Dashboard home** | Stat cards (projects, services, new messages, 30-day views + sparkline), activity feed, quick actions | Numbers match the DB |
| 12 | **Settings + SEO** | Navigation and footer editors, socials, SEO defaults; `generateMetadata`, OG images, sitemap, robots | Nav/footer are no longer hardcoded |
| 13 | **Hardening** | a11y pass (axe), loading/error states everywhere, bundle check, Lighthouse, README for editors | Production build is clean and the checklist passes |

### Packages (Module 1)

```
@supabase/supabase-js @supabase/ssr
tailwindcss @tailwindcss/postcss tw-animate-css
shadcn (CLI) → radix-ui, class-variance-authority, clsx, tailwind-merge, lucide-react
next-themes sonner framer-motion
react-hook-form @hookform/resolvers zod
@dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
@tiptap/react @tiptap/pm @tiptap/starter-kit + extensions (Module 7)
```

### Environment

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=   # anon / publishable key
SUPABASE_SECRET_KEY=                    # service role; used ONLY by scripts/seed-content.ts, never imported by app code
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```
