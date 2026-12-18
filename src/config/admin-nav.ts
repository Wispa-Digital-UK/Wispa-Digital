import type { AdminNavGroup } from "@/types/config";

/** The admin's sections. Items show only for roles with their permission; badges show what is waiting. */
export const adminNav: AdminNavGroup[] = [
  {
    label: "Overview",
    items: [
      { label: "Dashboard", href: "/admin", icon: "dashboard" },
      { label: "Analytics", href: "/admin/analytics", icon: "analytics", permission: "analytics:view" },
    ],
  },
  {
    label: "Sales / CRM",
    items: [
      { label: "Leads pipeline", href: "/admin/leads", icon: "leads", permission: "leads:view", badge: "leads" },
      { label: "Clients", href: "/admin/clients", icon: "clients", permission: "clients:view" },
      { label: "Proposals", href: "/admin/proposals", icon: "proposals", permission: "proposals:view" },
      { label: "Invoices and payments", href: "/admin/invoices", icon: "invoices", permission: "invoices:view", badge: "invoices" },
    ],
  },
  {
    label: "Projects",
    items: [
      { label: "Active projects", href: "/admin/projects", icon: "projects", permission: "projects:view" },
      { label: "Tasks", href: "/admin/tasks", icon: "tasks", permission: "tasks:view" },
      { label: "Deliverables", href: "/admin/deliverables", icon: "deliverables", permission: "deliverables:view" },
    ],
  },
  {
    label: "Content",
    items: [
      { label: "Pages", href: "/admin/pages", icon: "pages", permission: "content:view" },
      { label: "Services", href: "/admin/services", icon: "services", permission: "content:view" },
      { label: "Case studies", href: "/admin/work", icon: "work", permission: "content:view" },
      { label: "Blog posts", href: "/admin/blog", icon: "blog", permission: "content:view" },
      { label: "Team", href: "/admin/team", icon: "team", permission: "team:view" },
      { label: "Testimonials", href: "/admin/testimonials", icon: "testimonials", permission: "content:view" },
      { label: "Technologies", href: "/admin/technologies", icon: "technologies", permission: "content:view" },
      { label: "FAQs", href: "/admin/faqs", icon: "faqs", permission: "content:view" },
      { label: "Media", href: "/admin/media", icon: "media", permission: "media:view" },
    ],
  },
  {
    label: "Hiring",
    items: [
      { label: "Applicants", href: "/admin/applications", icon: "applications", permission: "careers:view", badge: "applications" },
      { label: "Job openings", href: "/admin/careers", icon: "careers", permission: "careers:view" },
      { label: "Pipeline", href: "/admin/hiring-pipeline", icon: "pipeline", permission: "careers:view" },
    ],
  },
  {
    label: "Inbox",
    items: [
      { label: "Enquiries", href: "/admin/enquiries", icon: "enquiries", permission: "enquiries:view", badge: "enquiries" },
      { label: "Client messages", href: "/admin/messages", icon: "messages", permission: "messages:view" },
    ],
  },
  {
    label: "Growth",
    items: [
      { label: "SEO", href: "/admin/seo", icon: "seo", permission: "seo:view" },
      { label: "Newsletter", href: "/admin/newsletter", icon: "newsletter", permission: "newsletter:view" },
      { label: "Campaigns", href: "/admin/campaigns", icon: "campaigns", permission: "campaigns:view" },
    ],
  },
  {
    label: "System",
    items: [
      { label: "Users and roles", href: "/admin/users", icon: "users", permission: "users:view" },
      { label: "Activity log", href: "/admin/activity", icon: "activity", permission: "activity:view" },
      { label: "Integrations", href: "/admin/integrations", icon: "integrations", permission: "integrations:view" },
      { label: "Site settings", href: "/admin/settings", icon: "settings", permission: "settings:view" },
      // The same library as Content > Media, under its own address so only one link glows at a time.
      { label: "Media library", href: "/admin/library", icon: "media", permission: "media:view" },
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
