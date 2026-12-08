import type { Permission } from "@/lib/permissions";

export type AdminIcon =
  | "dashboard"
  | "settings"
  | "pages"
  | "services"
  | "work"
  | "blog"
  | "team"
  | "testimonials"
  | "technologies"
  | "careers"
  | "applications"
  | "enquiries"
  | "media"
  | "users"
  | "activity";

export interface AdminNavItem {
  label: string;
  href: string;
  icon: AdminIcon;
  permission?: Permission;
}

export interface AdminNavGroup {
  label: string;
  items: AdminNavItem[];
}

export const adminNav: AdminNavGroup[] = [
  {
    label: "Overview",
    items: [{ label: "Dashboard", href: "/admin", icon: "dashboard" }],
  },
  {
    label: "Content",
    items: [
      { label: "Pages", href: "/admin/pages", icon: "pages" },
      { label: "Services", href: "/admin/services", icon: "services" },
      { label: "Case studies", href: "/admin/work", icon: "work" },
      { label: "Blog posts", href: "/admin/blog", icon: "blog" },
      { label: "Team", href: "/admin/team", icon: "team" },
      { label: "Testimonials", href: "/admin/testimonials", icon: "testimonials" },
      { label: "Technologies", href: "/admin/technologies", icon: "technologies" },
      { label: "Job openings", href: "/admin/careers", icon: "careers" },
    ],
  },
  {
    label: "Inbox",
    items: [
      { label: "Enquiries", href: "/admin/enquiries", icon: "enquiries" },
      { label: "Applications", href: "/admin/applications", icon: "applications" },
    ],
  },
  {
    label: "System",
    items: [
      { label: "Media library", href: "/admin/media", icon: "media" },
      { label: "Site settings", href: "/admin/settings", icon: "settings" },
      { label: "Users", href: "/admin/users", icon: "users", permission: "users:manage" },
      { label: "Activity log", href: "/admin/activity", icon: "activity" },
    ],
  },
];

export const ADMIN_PAGE_SIZE = 20;
