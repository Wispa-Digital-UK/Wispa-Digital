import type { AdminNavGroup, AdminSection, SectionTab } from "@/types/config";

/**
 * Pages that share one sidebar link and switch between each other with tabs. A tab shows only for roles with its
 * permission; the first tab a role can open is where its sidebar link goes.
 */
export const adminSectionTabs: Record<AdminSection, SectionTab[]> = {
  hiring: [
    { label: "Overview", href: "/admin/hiring", icon: "dashboard", permission: "jobs:view" },
    { label: "Job openings", href: "/admin/hiring/jobs", icon: "careers", permission: "jobs:view" },
    { label: "Applicants", href: "/admin/hiring/applicants", icon: "applications", permission: "applicants:view" },
    { label: "Filtered Candidates", href: "/admin/hiring/filtered", icon: "filtered", permission: "applicants:view" },
    { label: "Pipeline", href: "/admin/hiring/pipeline", icon: "pipeline", permission: "applicants:view", more: true },
    { label: "Shortlisted", href: "/admin/hiring/shortlisted", icon: "shortlisted", permission: "applicants:view" },
    { label: "Interviews", href: "/admin/hiring/interviews", icon: "interviews", permission: "interviews:view" },
    { label: "Selected", href: "/admin/hiring/selected", icon: "selected", permission: "applicants:view", more: true },
    { label: "Offers", href: "/admin/hiring/offers", icon: "offers", permission: "applicants:view", more: true },
    { label: "Rejected", href: "/admin/hiring/rejected", icon: "rejected", permission: "applicants:view", more: true },
    { label: "Duplicates", href: "/admin/hiring/duplicates", icon: "duplicates", permission: "applicants:view", more: true },
    { label: "Documents", href: "/admin/hiring/documents", icon: "documents", permission: "hrdocs:view", more: true },
    { label: "Reports", href: "/admin/hiring/reports", icon: "analytics", permission: "applicants:view", more: true },
    { label: "Settings", href: "/admin/hiring/settings", icon: "settings", permission: "jobs:edit", more: true },
  ],
  marketing: [
    { label: "Newsletter", href: "/admin/newsletter", icon: "newsletter", permission: "newsletter:view" },
    { label: "Campaigns", href: "/admin/campaigns", icon: "campaigns", permission: "campaigns:view" },
  ],
};

/**
 * The admin's sections. Items show only for roles with their permission, groups left empty are dropped, and badges
 * count only what is waiting on someone. A `section` item is one link for a group of tabbed pages: it shows when the
 * role can open any of them, goes to the first it can, and lights up on all of them (see adminNavFor).
 */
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
    ],
  },
  {
    label: "Projects",
    // Tasks, files, meetings and each project's inbox live inside the project's workspace; the badge counts projects
    // with client messages this person hasn't read.
    items: [{ label: "All projects", href: "/admin/projects", icon: "projects", permission: "projects:view", badge: "messages" }],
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
    label: "People",
    items: [
      { label: "Hiring", href: "/admin/hiring", icon: "applications", badge: "applications", section: "hiring" },
      { label: "Users and roles", href: "/admin/users", icon: "users", permission: "users:view" },
    ],
  },
  {
    label: "Inbox",
    items: [
      { label: "Enquiries", href: "/admin/enquiries", icon: "enquiries", permission: "enquiries:view", badge: "enquiries" },
    ],
  },
  {
    label: "Growth",
    items: [
      { label: "SEO", href: "/admin/seo", icon: "seo", permission: "seo:view" },
      { label: "Marketing", href: "/admin/newsletter", icon: "campaigns", section: "marketing" },
    ],
  },
  {
    label: "System",
    items: [
      { label: "Site settings", href: "/admin/settings", icon: "settings", permission: "settings:view" },
      { label: "Integrations", href: "/admin/integrations", icon: "integrations", permission: "integrations:view" },
      { label: "Activity log", href: "/admin/activity", icon: "activity", permission: "activity:view" },
    ],
  },
];

export const ADMIN_PAGE_SIZE = 20;

/** localStorage key that remembers a collapsed sidebar. */
export const SIDEBAR_STORAGE_KEY = "wispa-admin-sidebar";

/** localStorage key for the links pinned to the top of the sidebar (a JSON list of their hrefs). */
export const PINNED_NAV_STORAGE_KEY = "wispa-admin-pinned";

/** Links that can be pinned at most. */
export const PINNED_NAV_LIMIT = 6;

/** localStorage key for the admin colour theme ("light" or "dark"). Without one, the admin is dark. */
export const THEME_STORAGE_KEY = "wispa-admin-theme";
