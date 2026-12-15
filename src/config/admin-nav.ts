import type { AdminNavGroup } from "@/types/config";

/** The admin's sections. Items with a permission only show for roles that have it. */
export const adminNav: AdminNavGroup[] = [
  {
    label: "Overview",
    items: [{ label: "Dashboard", href: "/admin", icon: "dashboard" }],
  },
  {
    label: "Content",
    items: [
      { label: "Pages", href: "/admin/pages", icon: "pages", permission: "content:write" },
      { label: "Services", href: "/admin/services", icon: "services", permission: "content:write" },
      { label: "Case studies", href: "/admin/work", icon: "work", permission: "content:write" },
      { label: "Blog posts", href: "/admin/blog", icon: "blog", permission: "content:write" },
      { label: "Team", href: "/admin/team", icon: "team", permission: "content:write" },
      { label: "Testimonials", href: "/admin/testimonials", icon: "testimonials", permission: "content:write" },
      { label: "Technologies", href: "/admin/technologies", icon: "technologies", permission: "content:write" },
    ],
  },
  {
    label: "Hiring",
    items: [
      { label: "Applicants", href: "/admin/applications", icon: "applications", permission: "careers:manage" },
      { label: "Job openings", href: "/admin/careers", icon: "careers", permission: "careers:manage" },
    ],
  },
  {
    label: "Inbox",
    items: [{ label: "Enquiries", href: "/admin/enquiries", icon: "enquiries", permission: "inbox:manage" }],
  },
  {
    label: "Growth",
    items: [{ label: "SEO", href: "/admin/seo", icon: "seo", permission: "seo:manage" }],
  },
  {
    label: "System",
    items: [
      { label: "Media library", href: "/admin/media", icon: "media", permission: "media:manage" },
      { label: "Site settings", href: "/admin/settings", icon: "settings", permission: "settings:write" },
      { label: "Users", href: "/admin/users", icon: "users", permission: "users:manage" },
      // Hidden for now. The log still records changes and /admin/activity still opens; uncomment to bring it back.
      // { label: "Activity log", href: "/admin/activity", icon: "activity", permission: "activity:read" },
    ],
  },
];

export const ADMIN_PAGE_SIZE = 20;

/** localStorage key that remembers a collapsed sidebar. */
export const SIDEBAR_STORAGE_KEY = "wispa-admin-sidebar";

/** localStorage key that remembers which nav sections are folded shut (a JSON list of their labels). */
export const NAV_SECTIONS_STORAGE_KEY = "wispa-admin-nav-sections";

/** localStorage key for the admin colour theme ("light" or "dark"). Without one, the admin is dark. */
export const THEME_STORAGE_KEY = "wispa-admin-theme";
