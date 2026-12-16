import type { caseVisuals, employmentTypes, mediaKinds, serviceIcons, socialPlatforms, technologyCategories, workModes } from "@/config/options";
import type { siteDefaults } from "@/config/site";
import type { Permission } from "@/types/auth";
import type { NavCounts } from "@/types/services";
import type { Metric, RichTextDoc } from "@/types/content";
import type { ClientHealth, ClientStatus, LeadPriority, LeadSource, LeadStage } from "@/types/models/crm";

export type AdminIcon =
  | "dashboard"
  | "analytics"
  | "leads"
  | "clients"
  | "proposals"
  | "invoices"
  | "projects"
  | "tasks"
  | "deliverables"
  | "faqs"
  | "pipeline"
  | "messages"
  | "newsletter"
  | "campaigns"
  | "integrations"
  | "notifications"
  | "seo"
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
  /** Which of the sidebar's counts shows as a badge beside it. */
  badge?: keyof NavCounts;
}

export interface AdminNavGroup {
  label: string;
  items: AdminNavItem[];
}

export type TechnologyCategory = (typeof technologyCategories)[number]["value"];

export type MediaKind = (typeof mediaKinds)[number]["value"];

export type EmploymentType = (typeof employmentTypes)[number]["value"];

export type WorkMode = (typeof workModes)[number]["value"];

export type SocialPlatform = (typeof socialPlatforms)[number]["value"];

export type CaseVisual = (typeof caseVisuals)[number]["value"];

export type ServiceIcon = (typeof serviceIcons)[number]["value"];

export interface SeedCaseStudy {
  slug: string;
  title: string;
  clientName: string;
  summary: string;
  challenge: RichTextDoc;
  solution: RichTextDoc;
  results: RichTextDoc;
  metrics: Metric[];
  tags: string[];
  year: number;
  isFeatured: boolean;
}

export type SiteSettingsValues = typeof siteDefaults;

/** A demo client for `npm run db:seed`. */
export interface SeedClient {
  name: string;
  company: string;
  email: string;
  phone: string | null;
  status: ClientStatus;
  health: ClientHealth;
  notes: string | null;
}

/** A demo lead for `npm run db:seed`. Days are relative to the day the seed runs. */
export interface SeedLead {
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  budget: number | null;
  source: LeadSource;
  stage: LeadStage;
  priority: LeadPriority;
  details: string;
  addedDaysAgo: number;
  /** Negative means overdue. */
  followUpInDays: number | null;
  /** Index into the seeded clients, for leads that were won. */
  client: number | null;
}
